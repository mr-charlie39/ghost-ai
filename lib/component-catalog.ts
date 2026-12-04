import type { NodeShape } from "@/types/canvas";

export type ComponentCategory =
  | "Cloud Infrastructure"
  | "Compute"
  | "Containers"
  | "Kubernetes"
  | "Databases"
  | "Distributed Storage"
  | "Messaging"
  | "Networking"
  | "API Management"
  | "Authentication & Security"
  | "Monitoring & Observability"
  | "CI/CD"
  | "AI & Machine Learning"
  | "External Integrations"
  | "Frontend Technologies";

export const COMPONENT_CATEGORIES: readonly ComponentCategory[] = [
  "Cloud Infrastructure",
  "Compute",
  "Containers",
  "Kubernetes",
  "Databases",
  "Distributed Storage",
  "Messaging",
  "Networking",
  "API Management",
  "Authentication & Security",
  "Monitoring & Observability",
  "CI/CD",
  "AI & Machine Learning",
  "External Integrations",
  "Frontend Technologies",
] as const;

export interface CatalogComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  description: string;
  defaultShape: NodeShape;
  defaultColor: string;
  defaultTextColor: string;
  defaultPorts: readonly string[];
  keywords: readonly string[];
  docsUrl?: string;
}

function item(
  id: string,
  name: string,
  category: ComponentCategory,
  description: string,
  defaultShape: NodeShape,
  defaultColor: string,
  defaultTextColor: string,
  keywords: readonly string[] = []
): CatalogComponent {
  return {
    id,
    name,
    category,
    description,
    defaultShape,
    defaultColor,
    defaultTextColor,
    defaultPorts: ["top", "right", "bottom", "left"],
    keywords: [id, name.toLowerCase(), category.toLowerCase(), ...keywords],
  };
}

export const COMPONENT_CATALOG: readonly CatalogComponent[] = [
  // Cloud Infrastructure
  item("aws-cloud", "AWS Cloud", "Cloud Infrastructure", "Amazon Web Services cloud environment", "cloud", "#331B00", "#FF990A", ["aws"]),
  item("gcp-cloud", "Google Cloud", "Cloud Infrastructure", "Google Cloud Platform infrastructure", "cloud", "#10233D", "#52A8FF", ["gcp"]),
  item("azure-cloud", "Azure Cloud", "Cloud Infrastructure", "Microsoft Azure cloud platform", "cloud", "#10233D", "#52A8FF", ["azure"]),

  // Compute
  item("aws-ec2", "AWS EC2", "Compute", "Elastic Compute Cloud virtual server", "server-rack", "#331B00", "#FF990A", ["vm", "compute"]),
  item("aws-lambda", "AWS Lambda", "Compute", "Serverless event-driven function", "subroutine", "#331B00", "#FF990A", ["serverless", "faas"]),
  item("azure-functions", "Azure Functions", "Compute", "Serverless compute on Azure", "subroutine", "#10233D", "#52A8FF", ["serverless"]),
  item("cloud-run", "Google Cloud Run", "Compute", "Managed serverless container runtime", "pill", "#10233D", "#52A8FF", ["serverless", "container"]),
  item("worker-service", "Worker Service", "Compute", "Background job and async task processor", "pill", "#1F1F1F", "#EDEDED", ["worker", "cron"]),

  // Containers
  item("docker-image", "Docker Image", "Containers", "Immutable OCI container image", "document", "#10233D", "#52A8FF", ["oci"]),
  item("docker-container", "Docker Container", "Containers", "Isolated containerized runtime", "rectangle", "#10233D", "#52A8FF", ["container"]),
  item("docker-registry", "Docker Registry", "Containers", "Container image artifact registry", "folder", "#10233D", "#52A8FF", ["ecr", "ghcr"]),

  // Kubernetes
  item("k8s-ingress", "K8s Ingress", "Kubernetes", "Kubernetes HTTP/HTTPS ingress controller", "hexagon", "#10233D", "#52A8FF", ["ingress"]),
  item("k8s-deployment", "K8s Deployment", "Kubernetes", "Declarative stateless pod controller", "kubernetes-pod", "#10233D", "#52A8FF", ["pod", "replica"]),
  item("k8s-statefulset", "K8s StatefulSet", "Kubernetes", "Stateful workload controller with stable volumes", "kubernetes-pod", "#2E1938", "#BF7AF0", ["stateful"]),
  item("k8s-service", "K8s Service", "Kubernetes", "ClusterIP / LoadBalancer service discovery", "ring", "#10233D", "#52A8FF", ["svc"]),

  // Databases
  item("postgresql", "PostgreSQL", "Databases", "ACID relational database", "cylinder", "#10233D", "#52A8FF", ["sql", "pg", "rds"]),
  item("mysql", "MySQL", "Databases", "Relational SQL database", "cylinder", "#10233D", "#52A8FF", ["sql"]),
  item("mongodb", "MongoDB", "Databases", "Document-oriented NoSQL database", "cylinder", "#0F2E18", "#62C073", ["nosql", "document"]),
  item("redis", "Redis", "Databases", "In-memory cache and key-value store", "cylinder", "#3C1618", "#FF6166", ["cache", "kv"]),
  item("cassandra", "Cassandra", "Databases", "Distributed wide-column NoSQL store", "database-stack", "#062822", "#0AC7B4", ["nosql"]),
  item("cockroachdb", "CockroachDB", "Databases", "Distributed SQL database", "database-stack", "#2E1938", "#BF7AF0", ["newsql"]),
  item("dynamodb", "DynamoDB", "Databases", "Serverless key-value & document database", "cylinder", "#331B00", "#FF990A", ["aws", "nosql"]),
  item("firestore", "Firestore", "Databases", "Realtime document database", "cylinder", "#331B00", "#FF990A", ["firebase", "nosql"]),
  item("clickhouse", "ClickHouse", "Databases", "Columnar OLAP analytics database", "database-stack", "#331B00", "#FF990A", ["olap", "analytics"]),
  item("snowflake", "Snowflake", "Databases", "Cloud data warehouse", "database-stack", "#10233D", "#52A8FF", ["warehouse", "olap"]),
  item("elasticsearch", "Elasticsearch", "Databases", "Distributed full-text search & log engine", "database-stack", "#062822", "#0AC7B4", ["search"]),
  item("opensearch", "OpenSearch", "Databases", "Open-source search and analytics suite", "database-stack", "#10233D", "#52A8FF", ["search"]),

  // Distributed Storage
  item("s3", "Amazon S3", "Distributed Storage", "Scalable object storage bucket", "folder", "#0F2E18", "#62C073", ["blob", "object"]),
  item("minio", "MinIO", "Distributed Storage", "S3-compatible private object storage", "folder", "#3C1618", "#FF6166", ["s3", "object"]),
  item("vercel-blob", "Vercel Blob", "Distributed Storage", "Private/public object storage for artifacts", "folder", "#1F1F1F", "#EDEDED", ["blob"]),

  // Messaging
  item("kafka", "Apache Kafka", "Messaging", "Distributed event streaming platform", "parallelogram", "#2E1938", "#BF7AF0", ["stream", "events"]),
  item("rabbitmq", "RabbitMQ", "Messaging", "AMQP message broker and work queues", "parallelogram", "#331B00", "#FF990A", ["amqp", "queue"]),
  item("amazon-sqs", "Amazon SQS", "Messaging", "Managed message queue", "parallelogram", "#331B00", "#FF990A", ["queue"]),
  item("google-pubsub", "Google Pub/Sub", "Messaging", "Global event ingestion and delivery", "parallelogram", "#10233D", "#52A8FF", ["pubsub"]),

  // Networking
  item("nginx", "Nginx", "Networking", "Reverse proxy and HTTP load balancer", "hexagon", "#0F2E18", "#62C073", ["proxy", "lb"]),
  item("apache", "Apache HTTP", "Networking", "HTTP web server and proxy", "hexagon", "#3C1618", "#FF6166", ["httpd"]),
  item("traefik", "Traefik", "Networking", "Cloud-native edge router and ingress", "hexagon", "#062822", "#0AC7B4", ["proxy"]),
  item("cdn", "CDN", "Networking", "Edge content delivery network", "cloud", "#10233D", "#52A8FF", ["cloudfront", "cloudflare"]),
  item("dns", "DNS", "Networking", "Domain name resolution service", "triangle", "#10233D", "#52A8FF", ["route53"]),
  item("firewall", "Firewall", "Networking", "Network packet filtering boundary", "shield", "#3C1618", "#FF6166", ["security"]),
  item("waf", "WAF", "Networking", "Web Application Firewall", "shield", "#3C1618", "#FF6166", ["security"]),
  item("vpn", "VPN Gateway", "Networking", "Encrypted site-to-site tunnel", "shield", "#2E1938", "#BF7AF0", ["tunnel"]),
  item("router", "Router", "Networking", "Layer 3 network packet router", "ring", "#1F1F1F", "#EDEDED", ["l3"]),
  item("switch", "Switch", "Networking", "Layer 2 network switch", "rectangle", "#1F1F1F", "#EDEDED", ["l2"]),

  // API Management
  item("api-gateway", "API Gateway", "API Management", "Centralized API routing, rate limiting & auth", "diamond", "#062822", "#0AC7B4", ["gateway", "kong"]),
  item("graphql-server", "GraphQL Server", "API Management", "Typed GraphQL API federation layer", "hexagon", "#3A1726", "#F75F8F", ["graphql"]),
  item("websocket-server", "WebSocket Server", "API Management", "Bidirectional realtime socket server", "hexagon", "#062822", "#0AC7B4", ["ws", "realtime"]),

  // Authentication & Security
  item("oauth", "OAuth 2.0", "Authentication & Security", "Delegated authorization server", "shield", "#3C1618", "#FF6166", ["oidc"]),
  item("jwt", "JWT Auth", "Authentication & Security", "Stateless token verification service", "shield", "#331B00", "#FF990A", ["token"]),
  item("identity-provider", "Identity Provider", "Authentication & Security", "Clerk / Auth0 / Okta user identity", "shield", "#2E1938", "#BF7AF0", ["clerk", "sso"]),
  item("secrets-manager", "Secrets Manager", "Authentication & Security", "Encrypted secrets & KMS vault", "shield", "#3C1618", "#FF6166", ["vault", "kms"]),

  // Monitoring & Observability
  item("prometheus", "Prometheus", "Monitoring & Observability", "Time-series metrics scraping & alerting", "triangle", "#331B00", "#FF990A", ["metrics"]),
  item("grafana", "Grafana", "Monitoring & Observability", "Observability dashboards & visualization", "document", "#331B00", "#FF990A", ["dashboards"]),
  item("datadog", "Datadog", "Monitoring & Observability", "APM, logs, and infrastructure monitoring", "document", "#2E1938", "#BF7AF0", ["apm"]),

  // CI/CD
  item("github-actions", "GitHub Actions", "CI/CD", "Automated build, test, and deploy workflows", "trapezoid", "#1F1F1F", "#EDEDED", ["ci", "cd"]),
  item("jenkins", "Jenkins", "CI/CD", "Self-hosted CI/CD automation server", "trapezoid", "#3C1618", "#FF6166", ["ci"]),
  item("gitlab-ci", "GitLab CI", "CI/CD", "Integrated GitLab runner pipeline", "trapezoid", "#331B00", "#FF990A", ["ci"]),

  // AI & Machine Learning
  item("llm-gateway", "LLM Gateway", "AI & Machine Learning", "Model routing, fallback, and token metering", "diamond", "#2E1938", "#BF7AF0", ["ai", "gemini", "openai"]),
  item("vector-database", "Vector Database", "AI & Machine Learning", "High-dimensional embedding similarity store", "database-stack", "#2E1938", "#BF7AF0", ["pgvector", "pinecone"]),
  item("embedding-service", "Embedding Service", "AI & Machine Learning", "Text/multimodal vector embedding worker", "subroutine", "#2E1938", "#BF7AF0", ["rag"]),
  item("rag-pipeline", "RAG Pipeline", "AI & Machine Learning", "Retrieval-augmented generation orchestrator", "parallelogram", "#2E1938", "#BF7AF0", ["rag"]),

  // External Integrations
  item("stripe", "Stripe", "External Integrations", "Payments, billing, and webhook provider", "hexagon", "#2E1938", "#BF7AF0", ["payments"]),
  item("github-api", "GitHub API", "External Integrations", "Repository and webhook integration", "hexagon", "#1F1F1F", "#EDEDED", ["git"]),

  // Frontend Technologies
  item("react", "React App", "Frontend Technologies", "Client-side React SPA", "rectangle", "#10233D", "#52A8FF", ["spa", "ui"]),
  item("nextjs", "Next.js", "Frontend Technologies", "Full-stack React App Router web app", "rectangle", "#1F1F1F", "#EDEDED", ["ssr", "web"]),
  item("flutter", "Flutter Mobile", "Frontend Technologies", "Cross-platform iOS/Android client", "rectangle", "#10233D", "#52A8FF", ["mobile"]),
  item("end-user", "End User", "Frontend Technologies", "Human operator or browser client", "actor", "#1F1F1F", "#EDEDED", ["user", "client"]),
] as const;

export function getCatalogComponent(id: string): CatalogComponent | undefined {
  return COMPONENT_CATALOG.find((c) => c.id === id);
}

export function searchComponentCatalog(
  query: string,
  category?: ComponentCategory | "All"
): CatalogComponent[] {
  const normalized = query.trim().toLowerCase();
  return COMPONENT_CATALOG.filter((c) => {
    if (category && category !== "All" && c.category !== category) {
      return false;
    }
    if (!normalized) return true;
    return (
      c.name.toLowerCase().includes(normalized) ||
      c.id.toLowerCase().includes(normalized) ||
      c.description.toLowerCase().includes(normalized) ||
      c.keywords.some((kw) => kw.includes(normalized))
    );
  });
}
