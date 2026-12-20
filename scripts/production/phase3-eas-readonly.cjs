// Read-only queries through the installed EAS CLI. Never creates/links projects or credentials.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const cli = path.join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'eas-cli/build');
const SessionManager = require(path.join(cli, 'user/SessionManager')).default;
const { createGraphqlClient } = require(path.join(cli, 'commandUtils/context/contextUtils/createGraphqlClient'));
const { AppQuery } = require(path.join(cli, 'graphql/queries/AppQuery'));
(async () => {
  const session = new SessionManager({ setActor() {} });
  const client = createGraphqlClient({ accessToken: session.getAccessToken(), sessionSecret: session.getSessionSecret() }, { requestTimeoutMs: 15000 });
  const report = { scope: 'Read-only project identity lookup; no signing/push credential access or mutation.', projects: [] };
  for (const fullName of ['@vanvi1906/doan-kltn-mobile', '@vanvi1906/fixgo-worker', '@vanvi1906s-team/fixgo-worker']) {
    try {
      const app = await AppQuery.byFullNameAsync(client, fullName);
      report.projects.push({ fullName, status: 'FOUND', id: app.id, slug: app.slug });
    } catch (e) {
      report.projects.push({ fullName, status: 'NOT_FOUND_OR_NOT_ACCESSIBLE', codes: (e.graphQLErrors || []).map(x => x.extensions?.errorCode).filter(Boolean), networkError: !!e.networkError });
    }
  }
  fs.writeFileSync(path.resolve(__dirname, '../../docs/aws-production-deployment/evidence/phase3-eas-readonly.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
})().catch(() => { console.error('EAS read-only lookup failed; details withheld.'); process.exitCode = 1; });
