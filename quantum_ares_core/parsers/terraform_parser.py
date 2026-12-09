import re
from typing import Any, Dict, List, Optional, Set, Tuple
import hcl2
from quantum_ares_core.graph.models import InfraGraph, InfraNode, InfraEdge

VALID_ZONES = {"PUBLIC", "DMZ", "PRIVATE", "RESTRICTED"}
VALID_SENSITIVITY = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
VALID_PROTOCOLS = {"HTTP", "HTTPS", "TCP", "RDP", "SSH", "GRPC", "AMQP"}


def _unquote(val: Any) -> Any:
    """Strip surrounding HCL2 quotes from strings."""
    if isinstance(val, str):
        if len(val) >= 2 and val[0] == '"' and val[-1] == '"':
            return val[1:-1]
        return val
    return val


def _scalar(val: Any) -> Any:
    """Unwrap single-element lists produced by some HCL2 constructs."""
    if isinstance(val, list) and len(val) == 1:
        return _unquote(val[0])
    return _unquote(val)


def _map_resource_type(resource_type: str) -> str:
    rt = resource_type.lower()
    if any(k in rt for k in ("db", "rds", "dynamodb", "sql")):
        return "database"
    if any(k in rt for k in ("lb", "alb", "elb")):
        return "load_balancer"
    if any(k in rt for k in ("security_group", "waf", "firewall", "network_acl")):
        return "firewall"
    if any(k in rt for k in ("api_gateway", "apigateway")):
        return "api"
    if any(k in rt for k in ("iam_role", "iam_policy")):
        return "iam_role"
    if any(k in rt for k in ("elasticache", "redis", "memcache")):
        return "cache"
    if any(k in rt for k in ("sqs", "sns", "mq", "kafka")):
        return "message_queue"
    if any(k in rt for k in ("ecs", "eks", "docker", "container")):
        return "container"
    return "server"


def _port_to_protocol(port: int, raw_proto: Optional[str] = None) -> str:
    if raw_proto:
        p = _unquote(raw_proto).upper()
        if p in VALID_PROTOCOLS:
            return p
    if port == 443:
        return "HTTPS"
    if port in (80, 8080, 8000):
        return "HTTP"
    if port == 22:
        return "SSH"
    if port == 3389:
        return "RDP"
    if port in (5672, 5671):
        return "AMQP"
    if port == 50051:
        return "GRPC"
    return "TCP"


def _iter_strings(obj: Any) -> List[str]:
    """Recursively collect all string values from nested dicts/lists."""
    out: List[str] = []
    if isinstance(obj, str):
        out.append(_unquote(obj))
    elif isinstance(obj, list):
        for item in obj:
            out.extend(_iter_strings(item))
    elif isinstance(obj, dict):
        for v in obj.values():
            out.extend(_iter_strings(v))
    return out


def _extract_tags(props: Dict[str, Any]) -> Dict[str, str]:
    raw_tags = props.get("tags")
    if isinstance(raw_tags, list) and raw_tags and isinstance(raw_tags[0], dict):
        raw_tags = raw_tags[0]
    if not isinstance(raw_tags, dict):
        return {}
    return {_unquote(k): str(_scalar(v)) for k, v in raw_tags.items()}


def _has_open_cidr(rule: Dict[str, Any]) -> bool:
    for key in ("cidr_blocks", "ipv6_cidr_blocks"):
        cidrs = rule.get(key, [])
        if isinstance(cidrs, list):
            for c in cidrs:
                if _unquote(c) in ("0.0.0.0/0", "::/0"):
                    return True
    return False


def _extract_sg_ingress(props: Dict[str, Any]) -> Tuple[bool, List[Tuple[int, str, bool]]]:
    """Return (has_open_public_ingress, list of (port, protocol, open_public))."""
    ingress_list = props.get("ingress", [])
    if isinstance(ingress_list, dict):
        ingress_list = [ingress_list]
    if not isinstance(ingress_list, list):
        return False, []

    rules: List[Tuple[int, str, bool]] = []
    open_public = False
    for rule in ingress_list:
        if not isinstance(rule, dict):
            continue
        is_open = _has_open_cidr(rule)
        if is_open:
            open_public = True
        from_port = int(_scalar(rule.get("from_port", 0)) or 0)
        raw_proto = _scalar(rule.get("protocol", "tcp"))
        proto = _port_to_protocol(from_port, str(raw_proto))
        rules.append((from_port, proto, is_open))
    return open_public, rules


def _build_node(
    resource_type: str,
    r_name: str,
    props: Dict[str, Any],
    open_sg_ingress: bool,
    ingress_rules: List[Tuple[int, str, bool]],
) -> InfraNode:
    tags = _extract_tags(props)
    node_type = _map_resource_type(resource_type)
    display_name = str(_scalar(props.get("name")) or tags.get("Name") or r_name)

    zone = str(_scalar(props.get("zone")) or tags.get("Zone") or "").upper()
    if zone not in VALID_ZONES:
        pub_flag = _scalar(props.get("publicly_accessible"))
        if open_sg_ingress or pub_flag is True or "public" in r_name.lower():
            zone = "PUBLIC"
        elif "dmz" in r_name.lower() or "dmz" in str(_scalar(props.get("subnet_id", ""))).lower():
            zone = "DMZ"
        elif "restricted" in r_name.lower():
            zone = "RESTRICTED"
        else:
            zone = "PRIVATE"

    enc = str(_scalar(props.get("encryption_type")) or tags.get("Encryption") or "")
    if not enc:
        storage_enc = _scalar(props.get("storage_encrypted"))
        if storage_enc is False:
            enc = "NONE"
        elif props.get("kms_key_id") or storage_enc is True:
            enc = "AES-256"
        else:
            enc = "AES-256"

    sensitivity = str(_scalar(props.get("data_sensitivity")) or tags.get("Sensitivity") or "").upper()
    if sensitivity not in VALID_SENSITIVITY:
        sensitivity = "HIGH" if node_type == "database" else "MEDIUM"

    iam_roles: List[str] = []
    raw_roles = props.get("iam_roles")
    if isinstance(raw_roles, list):
        iam_roles = [str(_unquote(r)) for r in raw_roles]
    elif tags.get("IamRoles"):
        iam_roles = [r.strip() for r in tags["IamRoles"].split(",") if r.strip()]
    elif props.get("iam_instance_profile"):
        iam_roles = [str(_scalar(props["iam_instance_profile"]))]
    for s in _iter_strings(props.get("inline_policy", "")) + _iter_strings(props.get("policy", "")):
        if "*:*" in s or ('"Action": "*"' in s and '"Resource": "*"' in s):
            if "*:*" not in iam_roles:
                iam_roles.append("*:*")

    ports: List[int] = []
    raw_ports = props.get("ports")
    if isinstance(raw_ports, list):
        ports = [int(_unquote(p)) for p in raw_ports if str(_unquote(p)).isdigit()]
    elif props.get("port") is not None:
        ports = [int(_scalar(props["port"]))]
    elif ingress_rules:
        ports = sorted({p for p, _, _ in ingress_rules if p > 0})

    container_image = _scalar(props.get("container_image") or props.get("image") or tags.get("ContainerImage"))
    if container_image is not None:
        container_image = str(container_image)

    raw_ret = _scalar(props.get("retention_years") or props.get("backup_retention_period") or tags.get("RetentionYears") or 1)
    try:
        retention_years = max(1, int(raw_ret))
    except (TypeError, ValueError):
        retention_years = 1

    return InfraNode(
        id=f"{resource_type}.{r_name}",
        name=display_name,
        type=node_type,
        zone=zone,
        encryption_type=enc,
        data_sensitivity=sensitivity,
        iam_roles=iam_roles,
        ports=ports,
        container_image=container_image,
        retention_years=retention_years,
    )


def parse(filepath: str) -> InfraGraph:
    """
    3-tier Terraform parser:
    1. Full python-hcl2 parse (handles list-of-dicts `resource` blocks and extracts edges)
    2. Regex extraction fallback
    3. Minimal return on failure
    """
    nodes: List[InfraNode] = []
    edges: List[InfraEdge] = []

    try:
        with open(filepath, "r", encoding="utf-8") as f:
            content = f.read()

        # Tier 1: HCL2 Parse
        try:
            data = hcl2.loads(content)
            raw_resources = data.get("resource", [])
            if isinstance(raw_resources, dict):
                raw_resources = [raw_resources]

            parsed_items: List[Tuple[str, str, Dict[str, Any]]] = []
            sg_rules_by_id: Dict[str, List[Tuple[int, str, bool]]] = {}

            for res_block in raw_resources:
                if not isinstance(res_block, dict):
                    continue
                for raw_type, instances in res_block.items():
                    r_type = _unquote(raw_type)
                    if isinstance(instances, list):
                        # Normalize list of instance dicts if needed
                        merged: Dict[str, Any] = {}
                        for inst in instances:
                            if isinstance(inst, dict):
                                merged.update(inst)
                        instances = merged
                    if not isinstance(instances, dict):
                        continue
                    for raw_name, props in instances.items():
                        r_name = _unquote(raw_name)
                        if not isinstance(props, dict):
                            props = {}
                        parsed_items.append((r_type, r_name, props))

            for r_type, r_name, props in parsed_items:
                open_sg, sg_rules = _extract_sg_ingress(props)
                node = _build_node(r_type, r_name, props, open_sg, sg_rules)
                nodes.append(node)
                if sg_rules:
                    sg_rules_by_id[node.id] = sg_rules

            node_map: Dict[str, InfraNode] = {n.id: n for n in nodes}
            seen_edges: Set[Tuple[str, str, int]] = set()
            ref_pattern = re.compile(r"([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)")

            def _add_edge(src: str, dst: str, port: int, proto: str, auth: bool, trust: str) -> None:
                if src == dst or src not in node_map or dst not in node_map:
                    return
                key = (src, dst, port)
                if key in seen_edges:
                    return
                seen_edges.add(key)
                edges.append(
                    InfraEdge(
                        source_id=src,
                        target_id=dst,
                        protocol=proto if proto in VALID_PROTOCOLS else "TCP",
                        port=port,
                        auth_required=auth,
                        trust_level=trust,
                    )
                )

            for r_type, r_name, props in parsed_items:
                cur_id = f"{r_type}.{r_name}"
                cur_node = node_map[cur_id]
                tags = _extract_tags(props)

                # 1) Security group attachment edges: SG -> resource
                for sg_key in ("vpc_security_group_ids", "security_groups"):
                    for s in _iter_strings(props.get(sg_key, [])):
                        for m_type, m_name in ref_pattern.findall(s):
                            sg_id = f"{m_type}.{m_name}"
                            if sg_id in node_map:
                                sg_node = node_map[sg_id]
                                rules = sg_rules_by_id.get(sg_id, [(443, "HTTPS", False)])
                                for port, proto, is_open in rules:
                                    p = port if port > 0 else (cur_node.ports[0] if cur_node.ports else 443)
                                    auth = False if (is_open or sg_node.zone == "PUBLIC" or p in (22, 3389, 80)) else True
                                    trust = "UNTRUSTED" if (is_open or sg_node.zone == "PUBLIC") else "LOW"
                                    _add_edge(sg_id, cur_id, p, _port_to_protocol(p, proto), auth, trust)

                # 2) depends_on & property reference edges: cur_node -> referenced_node
                ref_strings = _iter_strings(props.get("depends_on", []))
                for k, v in props.items():
                    if k in ("vpc_security_group_ids", "security_groups", "depends_on", "tags", "ingress", "egress"):
                        continue
                    ref_strings.extend(_iter_strings(v))

                for s in ref_strings:
                    for m_type, m_name in ref_pattern.findall(s):
                        target_id = f"{m_type}.{m_name}"
                        if target_id in node_map and target_id != cur_id:
                            tgt_node = node_map[target_id]
                            # Avoid reversing an already-added SG->cur edge
                            if any(e.source_id == target_id and e.target_id == cur_id for e in edges):
                                continue
                            port = tgt_node.ports[0] if tgt_node.ports else (cur_node.ports[0] if cur_node.ports else 443)
                            proto = _port_to_protocol(port, tags.get("EdgeProtocol"))
                            auth_tag = tags.get("EdgeAuthRequired")
                            if auth_tag is not None:
                                auth = auth_tag.lower() == "true"
                            else:
                                auth = not (cur_node.zone == "PUBLIC" or port in (22, 3389, 80))
                            trust = tags.get("EdgeTrustLevel", "").upper()
                            if trust not in ("UNTRUSTED", "LOW", "MEDIUM", "HIGH"):
                                trust = "UNTRUSTED" if cur_node.zone == "PUBLIC" else ("LOW" if cur_node.zone == "DMZ" else "MEDIUM")
                            _add_edge(cur_id, target_id, port, proto, auth, trust)

        except Exception:
            # Tier 2: Regex Fallback
            resource_pattern = r'resource\s+"([^"]+)"\s+"([^"]+)"'
            matches = re.findall(resource_pattern, content)
            for r_type, r_name in matches:
                nodes.append(
                    InfraNode(
                        id=f"{r_type}.{r_name}",
                        name=r_name,
                        type=_map_resource_type(r_type),
                        zone="PUBLIC" if "0.0.0.0/0" in content and "security_group" in r_type else "PRIVATE",
                        encryption_type="NONE",
                        data_sensitivity="LOW",
                    )
                )

        # Tier 3: Minimal return if nothing found
        if not nodes:
            nodes.append(
                InfraNode(
                    id="manual-entry",
                    name="Imported Resource",
                    type="server",
                    zone="DMZ",
                    encryption_type="NONE",
                    data_sensitivity="LOW",
                )
            )

    except Exception as e:
        print(f"Terraform parsing warning: {str(e)}")

    return InfraGraph(nodes=nodes, edges=edges)
