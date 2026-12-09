resource "aws_security_group" "fw_ext" {
  name = "External Firewall"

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

resource "aws_lb" "lb_web" {
  name                   = "Web Load Balancer"
  vpc_security_group_ids = [aws_security_group.fw_ext.id]
  depends_on             = [aws_api_gateway_rest_api.web_main]

  tags = {
    Zone           = "DMZ"
    Encryption     = "RSA-2048"
    Sensitivity    = "MEDIUM"
    RetentionYears = "2"
  }
}

resource "aws_api_gateway_rest_api" "web_main" {
  name       = "Online Banking Portal"
  depends_on = [aws_instance.app_core]

  tags = {
    Zone             = "DMZ"
    Encryption       = "RSA-2048"
    Sensitivity      = "HIGH"
    IamRoles         = "web-portal-role"
    ContainerImage   = "nginx:1.20.1"
    RetentionYears   = "5"
    EdgeProtocol     = "HTTP"
    EdgeAuthRequired = "false"
  }
}

resource "aws_instance" "app_core" {
  ami        = "ami-0c55b159cbfafe1f0"
  depends_on = [aws_db_instance.db_prod, aws_elasticache_cluster.cache_redis]

  tags = {
    Name           = "Core Banking App"
    Zone           = "PRIVATE"
    Encryption     = "ECC"
    Sensitivity    = "HIGH"
    IamRoles       = "bank-app-role"
    RetentionYears = "7"
  }
}

resource "aws_db_instance" "db_prod" {
  identifier              = "db-prod"
  engine                  = "postgres"
  port                    = 5432
  backup_retention_period = 10

  tags = {
    Name        = "High-Value Transaction DB"
    Zone        = "PRIVATE"
    Encryption  = "RSA-2048"
    Sensitivity = "CRITICAL"
    IamRoles    = "db-admin-role"
  }
}

resource "aws_elasticache_cluster" "cache_redis" {
  cluster_id = "cache-redis"
  engine     = "redis"
  port       = 6379

  tags = {
    Name           = "Session Cache"
    Zone           = "PRIVATE"
    Encryption     = "NONE"
    Sensitivity    = "HIGH"
    ContainerImage = "redis:6.2.0"
  }
}
