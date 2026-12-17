# agents.sohopay.ai CDK

Two stacks share one definition (`lib/agents-skills-stack.ts`): private S3, CloudFront (OAC), ACM, Route53, and a GitHub OIDC deploy role for `sohopay/skills` `develop`.

| Stack | Host | Deploy role |
|-------|------|-------------|
| `AgentsSkillsAiStack` | `agents.sohopay.ai` | `SohoPaySkillsAiGitHubDeployRole` |
| `AgentsSkillsStack` | `agents.sohopay.xyz` (old) | `SohoPaySkillsGitHubDeployRole` |

CI publishes to whichever stack the GitHub secrets point at. Name the stack in every `cdk deploy`.

Operator steps (deploy, GitHub secrets, first publish, go-live curls): [MANUAL-BOOTSTRAP.md](./MANUAL-BOOTSTRAP.md).
