resource "aws_security_group" "waf_entry" {
  name = "WAF Entry Point"

  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Encryption  = "TLS-1.3"
    Sensitivity = "LOW"
  }
}

resource "aws_api_gateway_rest_api" "gov_portal" {
  name                   = "Gov Service Portal"
  vpc_security_group_ids = [aws_security_group.waf_entry.id]
  depends_on             = [aws_api_gateway_rest_api.api_gateway]

  tags = {
    Zone             = "DMZ"
    Encryption       = "RSA-2048"
    Sensitivity      = "HIGH"
    IamRoles         = "gov-portal-role"
    ContainerImage   = "log4j:2.14.1"
    RetentionYears   = "7"
    EdgeAuthRequired = "false"
  }
}

resource "aws_api_gateway_rest_api" "api_gateway" {
  name       = "Internal API Gateway"
  port       = 8443
  depends_on = [aws_db_instance.data_vault]

  tags = {
    Zone           = "DMZ"
    Encryption     = "ECC"
    Sensitivity    = "HIGH"
    IamRoles       = "api-gw-role"
    ContainerImage = "http2:1.0"
    RetentionYears = "5"
  }
}

resource "aws_iam_role" "id_server" {
  name       = "Identity Provider"
  depends_on = [aws_api_gateway_rest_api.api_gateway]

  tags = {
    Zone             = "PRIVATE"
    Encryption       = "RSA-2048"
    Sensitivity      = "CRITICAL"
    IamRoles         = "gov-idp-admin"
    RetentionYears   = "10"
    EdgeAuthRequired = "true"
  }
}

resource "aws_db_instance" "data_vault" {
  identifier              = "data-vault"
  engine                  = "postgres"
  port                    = 5432
  backup_retention_period = 25

  tags = {
    Name        = "Classified Data Vault"
    Zone        = "RESTRICTED"
    Encryption  = "RSA-2048"
    Sensitivity = "CRITICAL"
    IamRoles    = "vault-admin"
  }
}
