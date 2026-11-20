# Third-Party Processor Registry

Required by `docs/features/legal/README.md` §44. This is the first version of the registry. The contracts and the policies of every provider must be reviewed before the paid launch.

Operator: Hoàng Tiến Dũng (individual). Contact: htdung.vnn@gmail.com.

| Provider | Purpose | Data processed | Data location | Retention | Contract / policy | Required |
| --- | --- | --- | --- | --- | --- | --- |
| Cloudflare (Workers, D1) | Hosting of the API and the database | Every record of the product: account, onboarding answers, meals, workouts, measurements, coach conversations, subscription and payment records | Cloudflare global network | Until the user deletes the data, except records that the law requires AIVO to keep | To review | Required |
| Cloudflare (Workers AI, AI Gateway) | Inference of the coach and the food scan | The data related to one request: question, meal photo, minimal context. Usage rows keep tokens and cost, never a prompt or an answer | Cloudflare global network | Usage metadata in the `ai_usage` table | To review | Required |
| Cloudflare Email | Delivery of the sign-in OTP | Email address, one-time code | Cloudflare global network | Not stored by AIVO beyond the OTP lifetime | To review | Required for email sign-in |
| Google | Sign-in with Google | Email, name, avatar | Google infrastructure | Governed by the Google account | To review | Optional |
| Facebook | Sign-in with Facebook | Email, name, avatar | Meta infrastructure | Governed by the Facebook account | To review | Optional |
| SePay | Bank-transfer payment and reconciliation (VietQR) | Order reference, transfer amount, transfer content, transaction data | SePay and the banks | Per accounting and tax obligations | To review | Required for paid plans |

## Not used

No analytics provider and no error-monitoring provider is registered. Add a row here before one is introduced.
