import pytest
from quantum_ares_core.parsers import json_parser, terraform_parser, yaml_parser
from quantum_ares_core.pipeline.runner import run_pipeline


def test_json_parser_valid_and_invalid(tmp_path):
    good = tmp_path / "good.json"
    good.write_text(
        '{"nodes": [{"id": "n1", "name": "N1", "type": "server", "zone": "PRIVATE", '
        '"encryption_type": "AES-256", "data_sensitivity": "LOW"}], "edges": []}',
        encoding="utf-8",
    )
    graph = json_parser.parse(str(good))
    assert len(graph.nodes) == 1
    assert graph.nodes[0].id == "n1"

    bad = tmp_path / "bad.json"
    bad.write_text("[1, 2, 3]", encoding="utf-8")
    with pytest.raises(ValueError):
        json_parser.parse(str(bad))


def test_yaml_parser_valid_and_invalid(tmp_path):
    good = tmp_path / "good.yaml"
    good.write_text(
        "nodes:\n"
        "  - id: n1\n"
        "    name: N1\n"
        "    type: server\n"
        "    zone: PRIVATE\n"
        "    encryption_type: AES-256\n"
        "    data_sensitivity: LOW\n"
        "edges: []\n",
        encoding="utf-8",
    )
    graph = yaml_parser.parse(str(good))
    assert len(graph.nodes) == 1
    assert graph.nodes[0].id == "n1"

    bad = tmp_path / "bad.yaml"
    bad.write_text("- item1\n- item2\n", encoding="utf-8")
    with pytest.raises(ValueError):
        yaml_parser.parse(str(bad))


def test_terraform_parser_open_sg_edges_and_fallbacks(tmp_path):
    tf_file = tmp_path / "infra.tf"
    tf_file.write_text(
        '''
resource "aws_security_group" "open_sg" {
  name = "open-sg"
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_db_instance" "db" {
  identifier = "prod-db"
  vpc_security_group_ids = [aws_security_group.open_sg.id]
}
''',
        encoding="utf-8",
    )
    graph = terraform_parser.parse(str(tf_file))
    nodes_by_id = {n.id: n for n in graph.nodes}
    assert "aws_security_group.open_sg" in nodes_by_id
    assert nodes_by_id["aws_security_group.open_sg"].zone == "PUBLIC"
    assert "aws_db_instance.db" in nodes_by_id
    assert nodes_by_id["aws_db_instance.db"].type == "database"
    assert any(
        e.source_id == "aws_security_group.open_sg"
        and e.target_id == "aws_db_instance.db"
        and e.trust_level == "UNTRUSTED"
        for e in graph.edges
    )

    # Empty TF triggers Tier-3 minimal node
    empty_tf = tmp_path / "empty.tf"
    empty_tf.write_text("# empty terraform\n", encoding="utf-8")
    empty_graph = terraform_parser.parse(str(empty_tf))
    assert len(empty_graph.nodes) == 1
    assert empty_graph.nodes[0].id == "manual-entry"


def test_run_pipeline_on_fixture():
    res = run_pipeline("docs/examples/bank.json")
    assert "scores" in res
    assert "confidence" in res
    assert res["confidence"]["parser_tier"] == "json"
