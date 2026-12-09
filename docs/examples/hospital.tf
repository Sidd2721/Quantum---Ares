resource "aws_security_group" "pacs_public_sg" {
  name = "PACS Public Ingress"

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

resource "aws_api_gateway_rest_api" "pacs_router" {
  name                   = "PACS Imaging Gateway"
  vpc_security_group_ids = [aws_security_group.pacs_public_sg.id]
  depends_on             = [aws_db_instance.ehr_primary]

  tags = {
    Zone             = "PUBLIC"
    Encryption       = "RSA-2048"
    Sensitivity      = "HIGH"
    IamRoles         = "pacs-gateway-role"
    ContainerImage   = "nginx:1.20.1"
    RetentionYears   = "7"
    EdgeAuthRequired = "false"
  }
}

resource "aws_instance" "nurse_station" {
  ami        = "ami-0hospital001"
  port       = 3389
  depends_on = [aws_db_instance.ehr_primary]

  tags = {
    Name             = "Nursing Terminal"
    Zone             = "DMZ"
    Encryption       = "AES-128"
    Sensitivity      = "MEDIUM"
    IamRoles         = "nurse-terminal-role"
    RetentionYears   = "2"
    EdgeAuthRequired = "false"
  }
}

resource "aws_api_gateway_rest_api" "billing_api" {
  name       = "Medical Billing API"
  depends_on = [aws_db_instance.ehr_primary]

  tags = {
    Zone             = "DMZ"
    Encryption       = "NONE"
    Sensitivity      = "HIGH"
    IamRoles         = "billing-service-role"
    ContainerImage   = "openssl:1.1.1"
    RetentionYears   = "5"
    EdgeAuthRequired = "false"
  }
}

resource "aws_db_instance" "ehr_primary" {
  identifier              = "ehr-primary"
  engine                  = "postgres"
  port                    = 5432
  backup_retention_period = 15
  depends_on              = [aws_instance.med_device_1]

  tags = {
    Name             = "EHR Database"
    Zone             = "PRIVATE"
    Encryption       = "AES-128"
    Sensitivity      = "CRITICAL"
    IamRoles         = "ehr-db-role"
    EdgeAuthRequired = "false"
  }
}

resource "aws_instance" "med_device_1" {
  ami  = "ami-0meddevice01"
  port = 22

  tags = {
    Name           = "MRI Scanner Node"
    Zone           = "PRIVATE"
    Encryption     = "NONE"
    Sensitivity    = "CRITICAL"
    IamRoles       = "*:*"
    RetentionYears = "10"
  }
}
