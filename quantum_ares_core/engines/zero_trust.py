import ast
import json
import operator
import os
from typing import Any, Dict, Iterable, List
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


class SafeRuleEvaluator:
    """Whitelisted AST evaluator for Zero Trust rule expressions."""

    def evaluate(self, expr: str, graph: nx.DiGraph) -> Any:
        if not isinstance(expr, str) or not expr.strip():
            raise ValueError("Rule check expression must be a non-empty string")
        try:
            tree = ast.parse(expr, mode="eval")
        except SyntaxError as exc:
            raise ValueError(f"Invalid rule syntax: {exc}") from exc

        scope: Dict[str, Any] = {"G": graph, **_SAFE_BUILTINS}
        return self._eval_node(tree.body, scope)

    def _eval_node(self, node: ast.AST, scope: Dict[str, Any]) -> Any:
        if isinstance(node, ast.Constant):
            return node.value

        if isinstance(node, ast.Name):
            if node.id.startswith("_") or node.id not in scope:
                raise ValueError(f"Disallowed or unknown identifier: {node.id}")
            return scope[node.id]

        if isinstance(node, ast.List):
            return [self._eval_node(elt, scope) for elt in node.elts]

        if isinstance(node, ast.Tuple):
            return tuple(self._eval_node(elt, scope) for elt in node.elts)

        if isinstance(node, ast.Set):
            return {self._eval_node(elt, scope) for elt in node.elts}

        if isinstance(node, ast.Dict):
            return {
                self._eval_node(k, scope): self._eval_node(v, scope)
                for k, v in zip(node.keys, node.values)
                if k is not None
            }

        if isinstance(node, ast.UnaryOp):
            op = _UNARY_OPS.get(type(node.op))
            if op is None:
                raise ValueError(f"Disallowed unary operator: {type(node.op).__name__}")
            return op(self._eval_node(node.operand, scope))

        if isinstance(node, ast.BinOp):
            op = _BIN_OPS.get(type(node.op))
            if op is None:
                raise ValueError(f"Disallowed binary operator: {type(node.op).__name__}")
            return op(self._eval_node(node.left, scope), self._eval_node(node.right, scope))

        if isinstance(node, ast.BoolOp):
            if isinstance(node.op, ast.And):
                val = True
                for v in node.values:
                    val = self._eval_node(v, scope)
                    if not val:
                        return val
                return val
            if isinstance(node.op, ast.Or):
                val = False
                for v in node.values:
                    val = self._eval_node(v, scope)
                    if val:
                        return val
                return val
            raise ValueError(f"Disallowed boolean operator: {type(node.op).__name__}")

        if isinstance(node, ast.Compare):
            left = self._eval_node(node.left, scope)
            for op_node, comp_node in zip(node.ops, node.comparators):
                op = _CMP_OPS.get(type(op_node))
                if op is None:
                    raise ValueError(f"Disallowed comparison operator: {type(op_node).__name__}")
                right = self._eval_node(comp_node, scope)
                if not op(left, right):
                    return False
                left = right
            return True

        if isinstance(node, ast.IfExp):
            cond = self._eval_node(node.test, scope)
            return self._eval_node(node.body if cond else node.orelse, scope)

        if isinstance(node, ast.Subscript):
            target = self._eval_node(node.value, scope)
            key = self._eval_node(node.slice, scope)
            return target[key]

        if isinstance(node, ast.Attribute):
            if node.attr.startswith("_"):
                raise ValueError(f"Disallowed private/dunder attribute access: {node.attr}")
            obj = self._eval_node(node.value, scope)
            if isinstance(obj, nx.DiGraph):
                if node.attr not in _SAFE_GRAPH_ATTRS:
                    raise ValueError(f"Disallowed graph attribute: {node.attr}")
                return getattr(obj, node.attr)
            if isinstance(obj, str) and node.attr in _SAFE_METHOD_CALLS[str]:
                return getattr(obj, node.attr)
            if isinstance(obj, dict) and node.attr in _SAFE_METHOD_CALLS[dict]:
                return getattr(obj, node.attr)
            raise ValueError(f"Disallowed attribute '{node.attr}' on type {type(obj).__name__}")

        if isinstance(node, ast.Call):
            if node.keywords or any(isinstance(a, ast.Starred) for a in node.args):
                raise ValueError("Keyword and starred arguments are disallowed in rule checks")

            if isinstance(node.func, ast.Name):
                if node.func.id.startswith("_") or node.func.id not in _SAFE_BUILTINS:
                    raise ValueError(f"Disallowed function call: {node.func.id}")
                fn = _SAFE_BUILTINS[node.func.id]
                args = [self._eval_node(a, scope) for a in node.args]
                return fn(*args)

            if isinstance(node.func, ast.Attribute):
                bound_method = self._eval_node(node.func, scope)
                if not callable(bound_method):
                    raise ValueError(f"Attribute is not callable: {node.func.attr}")
                args = [self._eval_node(a, scope) for a in node.args]
                return bound_method(*args)

            raise ValueError(f"Disallowed call target: {type(node.func).__name__}")

        if isinstance(node, ast.ListComp):
            return list(self._eval_comprehension(node.elt, node.generators, scope))

        if isinstance(node, ast.GeneratorExp):
            return self._eval_comprehension(node.elt, node.generators, scope)

        raise ValueError(f"Unsafe or unsupported AST node: {type(node).__name__}")

    def _eval_comprehension(
        self,
        elt: ast.AST,
        generators: List[ast.comprehension],
        scope: Dict[str, Any],
    ) -> Iterable[Any]:
        def _recurse(gen_idx: int, cur_scope: Dict[str, Any]) -> Iterable[Any]:
            if gen_idx == len(generators):
                yield self._eval_node(elt, cur_scope)
                return

            gen = generators[gen_idx]
            if gen.is_async:
                raise ValueError("Async comprehensions are disallowed")

            iterable = self._eval_node(gen.iter, cur_scope)
            for item in iterable:
                next_scope = dict(cur_scope)
                self._bind_target(gen.target, item, next_scope)
                if all(self._eval_node(cond, next_scope) for cond in gen.ifs):
                    yield from _recurse(gen_idx + 1, next_scope)

        return _recurse(0, scope)

    def _bind_target(self, target: ast.AST, value: Any, scope: Dict[str, Any]) -> None:
        if isinstance(target, ast.Name):
            if target.id.startswith("_"):
                raise ValueError(f"Disallowed loop variable name: {target.id}")
            scope[target.id] = value
        elif isinstance(target, (ast.Tuple, ast.List)):
            items = list(value)
            if len(items) != len(target.elts):
                raise ValueError("Target unpacking length mismatch")
            for sub_target, sub_val in zip(target.elts, items):
                self._bind_target(sub_target, sub_val, scope)
        else:
            raise ValueError(f"Disallowed comprehension target: {type(target).__name__}")


def safe_eval_rule(expr: str, graph: nx.DiGraph) -> Any:
    """Evaluate a Zero Trust rule check expression with the AST whitelist."""
    return SafeRuleEvaluator().evaluate(expr, graph)


class ZeroTrustEngine:
    def __init__(self):
        self.rules = self._load_rules()
        self._evaluator = SafeRuleEvaluator()

    def _load_rules(self):
        path = os.path.join(os.path.dirname(__file__), "..", "rules", "zt-rules-v1.0.json")
        with open(path, "r") as f:
            return json.load(f)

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
