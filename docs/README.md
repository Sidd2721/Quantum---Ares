# Quantum-Ares Documentation Hub

This index organizes all repository documentation by topic so contributors, reviewers, and operators can locate authoritative references quickly.

---

## 1. Getting Started & Project Overview

- [Project README](../README.md) — product overview, local setup, architecture diagram, routes, and verification commands.
- [Contributing Guide](../CONTRIBUTING.md) — development workflow, code conventions, and reporting guidelines.
- [Changelog](../CHANGELOG.md) — release history and notable changes.
- [Release Notes](RELEASE_NOTES.md) — release candidate summary and scope.

## 2. Architecture, Methodology & Core Engines

- [System Architecture](ARCHITECTURE.md) — deployment topology, Mermaid pipeline/auth diagrams, and layer-by-layer component map.
- [Tech Stack Reference](TECH_STACK.md) — complete pinned dependency inventory across frontend, backend, core engines, and infrastructure.
- [Codebase Map](CODEMAP.md) — frontend tree, route/component map, and refactor seams.
- [Complete Project State](PROJECT-COMPLETE-STATE.md) — detailed component map, runtime conditions, and current limitations.
- [Scoring Specification](SCORING.md) — Security Index formula, engine weights, QVI, and severity bands.
- [Methodology](METHODOLOGY.md) — deterministic graph analysis, confidence model, and evidence methodology.
- [Architecture Decisions](DECISIONS.md) — key technical decisions and trade-offs.

## 3. Benchmarks, Claims & Verification

- [Benchmark & Performance Report](BENCHMARK_REPORT.md) — profiling analysis, pipeline optimizations, before/after timings, and variance metrics.
- [Measured Claims](CLAIMS.md) — auto-generated metrics from `scripts/measure_claims.py` (rules, templates, coverage, fixtures, benchmarks, JS bundle).
- [Verification Evidence](EVIDENCE.md) — recorded verification matrix output from `scripts/verify.py`.
- [QA Checklist](QA_CHECKLIST.md) — release verification checklist.
- [Fresh Clone Evidence](FRESH_CLONE_EVIDENCE.md) — clean-checkout verification log.

## 4. API & Integration

- [API Contract](API_CONTRACT.md) — generated `/api/v1` contract notes (backed by [`openapi.json`](../openapi.json)).
- [Backend API Contract](QUANTUM-ARES-BACKEND-API-CONTRACT.md) — compatibility target and migration rules.
- [API v1 Migration Guide](MIGRATION_api_to_v1.md) — migrating from `/api` to `/api/v1`.
- [Integration Map](INTEGRATION_MAP.md) — frontend-to-backend integration mapping and endpoint wiring.
- [Integration Roadmap](QUANTUM-ARES-INTEGRATION-ROADMAP.md) — phased reliability and product roadmap.
- [CI Integration](CI_INTEGRATION.md) — GitHub Actions verification pipeline.

## 5. Security, Auth & Compliance

- [Security Model & Residual Risk](SECURITY.md) — threat model, trust boundaries, AST rule sandboxing, and residual risks.
- [Security Audit](SECURITY_AUDIT.md) — security tooling and audit notes.
- [Authentication Flow](AUTH-FLOW.md) — JWT, Clerk, disposable guest access, and tenant isolation.
- [SBOM](SBOM.json) — CycloneDX Software Bill of Materials.

## 6. Deployment & Operations

- [Deployment Guide](DEPLOY.md) — Neon Postgres, Render backend, Vercel frontend, smoke tests, and rollback procedures.
- [Environment Contract](ENV.md) — complete environment variable reference for local and production.
- [Operations Runbook](OPERATIONS_RUNBOOK.md) — incident correlation (`X-Request-ID`), monitoring, and troubleshooting.
- [Production Gaps](PROD_GAPS.md) — tracked production readiness items.

## 7. Design System & UI

- [Design Direction](../DESIGN.md) — visual language, tokens, typography, and interaction rules.
- [UI Revamp Strategy](UI-REVAMP-STRATEGY.md) — UI revamp thesis, workstreams, and verification matrix.
- [UI Component Guide](UI-COMPONENT-GUIDE.md) — shared component patterns and usage.
- [UI Implementation Status](UI-IMPLEMENTATION-STATUS.md) — current UI implementation tracking.
- [UI Alignment Audit](UI-ALIGNMENT-AUDIT-2026-12-13.md) — UI alignment review notes.

## 8. Audits, Gates & History

- [Repository Audit (2026-12-14)](AUDIT-2026-12-14.md) / [Audit](AUDIT.md)
- [Project Status & Comparison](PROJECT_STATUS_AND_COMPARISON.md)
- [Progress Log](PROGRESS.md)
- [G8 UX Evidence](G8_UX_EVIDENCE.md)
- [G10 Gate](G10_GATE.md) / [G10 Scorecard](G10_SCORECARD.md)
- [G14 Handoff](G14_HANDOFF.md)
- [Hostile Review](HOSTILE_REVIEW.md)
- [Role Reviews](ROLE_REVIEWS.md)
- [Dependencies](DEPENDENCIES.md)
- [Local Run Log](LOCAL_RUN_LOG.md)
- [Deck Edits](DECK_EDITS.md) / [Judge Pack](JUDGE_PACK.md) / [Resume Pack](RESUME_PACK.md)

## 9. Example Infrastructure Fixtures

Sample `.json`, `.yaml`, and `.tf` topologies used for demos, testing, and benchmarking live under [`docs/examples/`](examples/):
- `bank.{json,yaml,tf}`
- `government.{json,yaml,tf}`
- `hospital.{json,yaml,tf}`
