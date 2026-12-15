import ast
import json
import operator
import os
from functools import lru_cache
from typing import Any, Callable, Dict, Iterable, List, Tuple
import networkx as nx
from quantum_ares_core.graph.models import EngineResult, ViolationFinding

_SAFE_BUILTINS: Dict[str, Any] = {
    "any": any,
    "all": all,
    "len": len,
    "int": int,
    "float": float,
    "str": str,
    "bool": bool,
    "min": min,
    "max": max,
    "set": set,
    "list": list,
    "tuple": tuple,
    "sorted": sorted,
}

_SAFE_GRAPH_ATTRS = frozenset({
    "nodes",
    "edges",
    "predecessors",
    "successors",
    "neighbors",
    "in_edges",
    "out_edges",
})

_SAFE_METHOD_CALLS = {
    str: frozenset({"lower", "upper", "strip", "startswith", "endswith"}),
    dict: frozenset({"get", "keys", "values", "items"}),
}

_BIN_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
}

_UNARY_OPS = {
    ast.Not: operator.not_,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}

_CMP_OPS = {
    ast.Eq: operator.eq,
    ast.NotEq: operator.ne,
    ast.Lt: operator.lt,
    ast.LtE: operator.le,
    ast.Gt: operator.gt,
    ast.GtE: operator.ge,
    ast.In: lambda a, b: a in b,
    ast.NotIn: lambda a, b: a not in b,
    ast.Is: operator.is_,
    ast.IsNot: operator.is_not,
}


class _SafeGraphView:
    """Lightweight read-only facade caching NetworkX NodeView/EdgeView per evaluation."""

    __slots__ = (
        "nodes",
        "edges",
        "predecessors",
        "successors",
        "neighbors",
        "in_edges",
        "out_edges",
    )

    def __init__(self, graph: nx.DiGraph) -> None:
        self.nodes = graph.nodes
        self.edges = graph.edges
        self.predecessors = graph.predecessors
        self.successors = graph.successors
        self.neighbors = graph.neighbors
        self.in_edges = graph.in_edges
        self.out_edges = graph.out_edges


_BASE_BOUND_NAMES = frozenset({"G", *_SAFE_BUILTINS.keys()})


def _extract_target_names(target: ast.AST) -> Tuple[str, ...]:
    if isinstance(target, ast.Name):
        if target.id.startswith("_"):
            raise ValueError(f"Disallowed loop variable name: {target.id}")
        return (target.id,)
    if isinstance(target, (ast.Tuple, ast.List)):
        names: List[str] = []
        for sub in target.elts:
            names.extend(_extract_target_names(sub))
        return tuple(names)
    raise ValueError(f"Disallowed comprehension target: {type(target).__name__}")


def _make_binder(target: ast.AST) -> Callable[[Any, Dict[str, Any]], None]:
    if isinstance(target, ast.Name):
        key = target.id
        if key.startswith("_"):
            raise ValueError(f"Disallowed loop variable name: {key}")

        def _bind_name(value: Any, scope: Dict[str, Any]) -> None:
            scope[key] = value

        return _bind_name

    if isinstance(target, (ast.Tuple, ast.List)):
        sub_binders = tuple(_make_binder(sub) for sub in target.elts)
        expected_len = len(sub_binders)

        def _bind_seq(value: Any, scope: Dict[str, Any]) -> None:
            items = list(value)
            if len(items) != expected_len:
                raise ValueError("Target unpacking length mismatch")
            for binder, sub_val in zip(sub_binders, items):
                binder(sub_val, scope)

        return _bind_seq

    raise ValueError(f"Disallowed comprehension target: {type(target).__name__}")


def _compile_ast(node: ast.AST, bound_names: frozenset[str]) -> Callable[[Dict[str, Any]], Any]:
    if isinstance(node, ast.Constant):
        val = node.value
        return lambda _scope: val

    if isinstance(node, ast.Name):
        name = node.id
        if name.startswith("_") or name not in bound_names:
            raise ValueError(f"Disallowed or unknown identifier: {name}")
        return lambda scope: scope[name]

    if isinstance(node, ast.List):
        elts = tuple(_compile_ast(elt, bound_names) for elt in node.elts)
        return lambda scope: [fn(scope) for fn in elts]

    if isinstance(node, ast.Tuple):
        elts = tuple(_compile_ast(elt, bound_names) for elt in node.elts)
        return lambda scope: tuple(fn(scope) for fn in elts)

    if isinstance(node, ast.Set):
        elts = tuple(_compile_ast(elt, bound_names) for elt in node.elts)
        return lambda scope: {fn(scope) for fn in elts}

    if isinstance(node, ast.Dict):
        pairs = tuple(
            (_compile_ast(k, bound_names), _compile_ast(v, bound_names))
            for k, v in zip(node.keys, node.values)
            if k is not None
        )
        return lambda scope: {k_fn(scope): v_fn(scope) for k_fn, v_fn in pairs}

    if isinstance(node, ast.UnaryOp):
        op = _UNARY_OPS.get(type(node.op))
        if op is None:
            raise ValueError(f"Disallowed unary operator: {type(node.op).__name__}")
        operand_fn = _compile_ast(node.operand, bound_names)
        return lambda scope: op(operand_fn(scope))

    if isinstance(node, ast.BinOp):
        op = _BIN_OPS.get(type(node.op))
        if op is None:
            raise ValueError(f"Disallowed binary operator: {type(node.op).__name__}")
        left_fn = _compile_ast(node.left, bound_names)
        right_fn = _compile_ast(node.right, bound_names)
        return lambda scope: op(left_fn(scope), right_fn(scope))

    if isinstance(node, ast.BoolOp):
        val_fns = tuple(_compile_ast(v, bound_names) for v in node.values)
        if isinstance(node.op, ast.And):
            if len(val_fns) == 2:
                fn0, fn1 = val_fns
                return lambda scope: fn0(scope) and fn1(scope)
            if len(val_fns) == 3:
                fn0, fn1, fn2 = val_fns
                return lambda scope: fn0(scope) and fn1(scope) and fn2(scope)

            def _and(scope: Dict[str, Any]) -> Any:
                val: Any = True
                for fn in val_fns:
                    val = fn(scope)
                    if not val:
                        return val
                return val

            return _and

        if isinstance(node.op, ast.Or):
            if len(val_fns) == 2:
                fn0, fn1 = val_fns
                return lambda scope: fn0(scope) or fn1(scope)

            def _or(scope: Dict[str, Any]) -> Any:
                val: Any = False
                for fn in val_fns:
                    val = fn(scope)
                    if val:
                        return val
                return val

            return _or

        raise ValueError(f"Disallowed boolean operator: {type(node.op).__name__}")

    if isinstance(node, ast.Compare):
        left_fn = _compile_ast(node.left, bound_names)
        checks: List[Tuple[Callable[[Any, Any], bool], Callable[[Dict[str, Any]], Any]]] = []
        for op_node, comp_node in zip(node.ops, node.comparators):
            op = _CMP_OPS.get(type(op_node))
            if op is None:
                raise ValueError(f"Disallowed comparison operator: {type(op_node).__name__}")
            checks.append((op, _compile_ast(comp_node, bound_names)))
        if len(checks) == 1:
            op0, right0 = checks[0]
            return lambda scope: op0(left_fn(scope), right0(scope))

        def _cmp(scope: Dict[str, Any]) -> bool:
            left = left_fn(scope)
            for op_fn, r_fn in checks:
                right = r_fn(scope)
                if not op_fn(left, right):
                    return False
                left = right
            return True

        return _cmp

    if isinstance(node, ast.IfExp):
        test_fn = _compile_ast(node.test, bound_names)
        body_fn = _compile_ast(node.body, bound_names)
        else_fn = _compile_ast(node.orelse, bound_names)
        return lambda scope: body_fn(scope) if test_fn(scope) else else_fn(scope)

    if isinstance(node, ast.Subscript):
        target_fn = _compile_ast(node.value, bound_names)
        key_fn = _compile_ast(node.slice, bound_names)
        return lambda scope: target_fn(scope)[key_fn(scope)]

    if isinstance(node, ast.Attribute):
        attr = node.attr
        if attr.startswith("_"):
            raise ValueError(f"Disallowed private/dunder attribute access: {attr}")
        obj_fn = _compile_ast(node.value, bound_names)

        def _get_attr(scope: Dict[str, Any]) -> Any:
            obj = obj_fn(scope)
            if isinstance(obj, (nx.DiGraph, _SafeGraphView)):
                if attr not in _SAFE_GRAPH_ATTRS:
                    raise ValueError(f"Disallowed graph attribute: {attr}")
                return getattr(obj, attr)
            if isinstance(obj, str) and attr in _SAFE_METHOD_CALLS[str]:
                return getattr(obj, attr)
            if isinstance(obj, dict) and attr in _SAFE_METHOD_CALLS[dict]:
                return getattr(obj, attr)
            raise ValueError(f"Disallowed attribute '{attr}' on type {type(obj).__name__}")

        return _get_attr

    if isinstance(node, ast.Call):
        if node.keywords or any(isinstance(a, ast.Starred) for a in node.args):
            raise ValueError("Keyword and starred arguments are disallowed in rule checks")
        arg_fns = tuple(_compile_ast(a, bound_names) for a in node.args)

        if isinstance(node.func, ast.Name):
            fname = node.func.id
            if fname.startswith("_") or fname not in _SAFE_BUILTINS:
                raise ValueError(f"Disallowed function call: {fname}")
            fn = _SAFE_BUILTINS[fname]
            if len(arg_fns) == 1:
                a0 = arg_fns[0]
                return lambda scope: fn(a0(scope))
            return lambda scope: fn(*(a(scope) for a in arg_fns))

        if isinstance(node.func, ast.Attribute):
            method_fn = _compile_ast(node.func, bound_names)
            attr_name = node.func.attr
            if len(arg_fns) == 0:
                def _call0(scope: Dict[str, Any]) -> Any:
                    bound = method_fn(scope)
                    if not callable(bound):
                        raise ValueError(f"Attribute is not callable: {attr_name}")
                    return bound()
                return _call0
            if len(arg_fns) == 1:
                a0 = arg_fns[0]
                def _call1(scope: Dict[str, Any]) -> Any:
                    bound = method_fn(scope)
                    if not callable(bound):
                        raise ValueError(f"Attribute is not callable: {attr_name}")
                    return bound(a0(scope))
                return _call1

            def _call_n(scope: Dict[str, Any]) -> Any:
                bound = method_fn(scope)
                if not callable(bound):
                    raise ValueError(f"Attribute is not callable: {attr_name}")
                return bound(*(a(scope) for a in arg_fns))

            return _call_n

        raise ValueError(f"Disallowed call target: {type(node.func).__name__}")

    if isinstance(node, (ast.ListComp, ast.GeneratorExp)):
        is_list = isinstance(node, ast.ListComp)
        compiled_gens: List[Tuple[Callable[[Dict[str, Any]], Any], Callable[[Any, Dict[str, Any]], None], Tuple[Callable[[Dict[str, Any]], Any], ...]]] = []
        cur_names = bound_names
        for gen in node.generators:
            if gen.is_async:
                raise ValueError("Async comprehensions are disallowed")
            iter_fn = _compile_ast(gen.iter, cur_names)
            new_names = _extract_target_names(gen.target)
            cur_names = cur_names | frozenset(new_names)
            binder = _make_binder(gen.target)
            if_fns = tuple(_compile_ast(c, cur_names) for c in gen.ifs)
            compiled_gens.append((iter_fn, binder, if_fns))

        elt_fn = _compile_ast(node.elt, cur_names)

        if is_list and len(compiled_gens) == 1:
            iter_fn, binder, if_fns = compiled_gens[0]
            if not if_fns:
                def _listcomp0(scope: Dict[str, Any]) -> List[Any]:
                    loop_scope = dict(scope)
                    out: List[Any] = []
                    for item in iter_fn(scope):
                        binder(item, loop_scope)
                        out.append(elt_fn(loop_scope))
                    return out
                return _listcomp0
            if len(if_fns) == 1:
                cond0 = if_fns[0]
                def _listcomp1(scope: Dict[str, Any]) -> List[Any]:
                    loop_scope = dict(scope)
                    out: List[Any] = []
                    for item in iter_fn(scope):
                        binder(item, loop_scope)
                        if cond0(loop_scope):
                            out.append(elt_fn(loop_scope))
                    return out
                return _listcomp1
            def _listcomp_n(scope: Dict[str, Any]) -> List[Any]:
                loop_scope = dict(scope)
                out: List[Any] = []
                for item in iter_fn(scope):
                    binder(item, loop_scope)
                    if all(c(loop_scope) for c in if_fns):
                        out.append(elt_fn(loop_scope))
                return out
            return _listcomp_n

        def _gen_eval(scope: Dict[str, Any]) -> Iterable[Any]:
            def _recurse(idx: int, cur_scope: Dict[str, Any]) -> Iterable[Any]:
                if idx == len(compiled_gens):
                    yield elt_fn(cur_scope)
                    return
                iter_fn_i, binder_i, if_fns_i = compiled_gens[idx]
                loop_scope = dict(cur_scope)
                for item in iter_fn_i(cur_scope):
                    binder_i(item, loop_scope)
                    if all(c(loop_scope) for c in if_fns_i):
                        yield from _recurse(idx + 1, loop_scope)

            return _recurse(0, scope)

        if is_list:
            return lambda scope: list(_gen_eval(scope))
        return _gen_eval

    raise ValueError(f"Unsafe or unsupported AST node: {type(node).__name__}")


@lru_cache(maxsize=256)
def _compile_rule_expr(expr: str) -> Callable[[Dict[str, Any]], Any]:
    try:
        tree = ast.parse(expr, mode="eval")
    except SyntaxError as exc:
        raise ValueError(f"Invalid rule syntax: {exc}") from exc
    return _compile_ast(tree.body, _BASE_BOUND_NAMES)


@lru_cache(maxsize=1)
def _load_rules_cached(path: str) -> tuple[Dict[str, Any], ...]:
    with open(path, "r", encoding="utf-8") as f:
        return tuple(json.load(f))


class SafeRuleEvaluator:
    """Whitelisted AST evaluator for Zero Trust rule expressions."""

    def evaluate(self, expr: str, graph: nx.DiGraph) -> Any:
        if not isinstance(expr, str) or not expr.strip():
            raise ValueError("Rule check expression must be a non-empty string")
        compiled = _compile_rule_expr(expr)
        graph_view = _SafeGraphView(graph)
        scope: Dict[str, Any] = {"G": graph_view, **_SAFE_BUILTINS}
        return compiled(scope)


def safe_eval_rule(expr: str, graph: nx.DiGraph) -> Any:
    """Evaluate a Zero Trust rule check expression with the AST whitelist."""
    return SafeRuleEvaluator().evaluate(expr, graph)


class ZeroTrustEngine:
    def __init__(self):
        self.rules = self._load_rules()
        self._evaluator = SafeRuleEvaluator()

    def _load_rules(self):
        path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "rules", "zt-rules-v1.0.json"))
        return _load_rules_cached(path)

    def evaluate_check(self, check_expr: str, graph: nx.DiGraph) -> Any:
        """Safely evaluate a single rule check expression against a graph."""
        return self._evaluator.evaluate(check_expr, graph)

    def validate(self, graph: nx.DiGraph) -> EngineResult:
        violations = []
        counts = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0}

        for rule in self.rules:
            try:
                affected_node_ids = self._evaluator.evaluate(rule["check"], graph)

                if affected_node_ids:
                    node_ids = []
                    for item in affected_node_ids:
                        if isinstance(item, tuple):
                            node_ids.extend(list(item))
                        else:
                            node_ids.append(item)

                    node_ids = sorted(set(node_ids))

                    violations.append(ViolationFinding(
                        rule_id=rule["rule_id"],
                        severity=rule["severity"],
                        mitre_technique_id=rule["mitre_id"],
                        cvss_score=rule["cvss_base"],
                        affected_node_ids=node_ids,
                        description=rule["description"],
                        remediation_steps=rule["remediation"],
                        compliance_clauses=rule.get("compliance", [])
                    ))
                    counts[rule["severity"]] += 1
            except ValueError:
                raise
            except Exception as e:
                print(f"Error evaluating rule {rule['rule_id']}: {str(e)}")

        # Score formula: ZTS = max(0, 100 - (CRITICAL*15 + HIGH*8 + MEDIUM*3 + LOW*1))
        score = max(0.0, 100.0 - (counts["CRITICAL"] * 15 + counts["HIGH"] * 8 + counts["MEDIUM"] * 3 + counts["LOW"] * 1))

        return EngineResult(
            engine_name="zero_trust",
            score=float(score),
            violations=violations,
            metadata={"counts": counts}
        )
