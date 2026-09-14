// Jenkinsfile
pipeline {
    agent any

    options {
        // Pipeline writes to fixed paths (/tmp/grabitui-artifact,
        // /tmp/grabitui-sha.txt) — two overlapping builds would interleave
        // and could deploy a tarball that doesn't match the commit it was
        // built from.
        disableConcurrentBuilds()
    }

    environment {
        AWS_REGION = 'ap-south-1'
        S3_PREFIX  = 's3://gradient-deploy-676591241313/grabitui'
        TARGET_INSTANCE_ID = 'i-0e598231ef2b348c8'
        // NEXT_PUBLIC_* vars are inlined into the client JS bundle at `npm run
        // build` time, not at runtime — must be present here, not just in
        // deploy.sh's runtime env file, or client code ships with the bare
        // literal var name and every browser fetch 404s.
        NEXT_PUBLIC_API_URL = 'https://api.grabit365.com'
        NEXT_PUBLIC_CASHFREE_ENV = 'production'
        // Not a secret despite SSM storage: the NEXT_PUBLIC_ prefix means
        // "safe to ship in the browser bundle". Value from
        // /monitoring/dsn/grabit-web.
        NEXT_PUBLIC_SENTRY_DSN = 'https://113cf401662b4ccd970a7951cbbf8b05@monitor.unifiednexgrade.com/7'
        // Google Tag Manager container. Public by design (it is fetched by the
        // browser). GTM-NFS62RBB is the "Unified Nexgrade" GTM account's
        // letsgrabbit.com container: a Google Tag (base gtag.js library) plus a
        // GA4 Event tag firing on the custom "page_view" dataLayer event that
        // Analytics.tsx pushes on every route change, not on GTM's own
        // All-Pages trigger - the app is an SPA, so All Pages would double-count
        // the first pageview alongside that custom event.
        NEXT_PUBLIC_GTM_ID = 'GTM-NFS62RBB'
        // Microsoft Clarity project for letsgrabbit.com: heatmaps + session
        // recordings, free, separate from GTM/GA4. Public by design, same as
        // GTM above - it's a client-side tag id, not a secret.
        NEXT_PUBLIC_CLARITY_ID = 'yddgyur32p'
        // Search console ownership proof. Both are also verifiable by DNS TXT;
        // these render the meta-tag method so a DNS change is not required.
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = ''
        NEXT_PUBLIC_BING_SITE_VERIFICATION = ''
        // A VAPID public key is meant to be public (it's how a push service
        // verifies WE hold the matching private key, not a secret in itself) -
        // same reasoning as NEXT_PUBLIC_SENTRY_DSN above. The private key lives
        // only in preorderservice's env (GRABIT_VAPID_PRIVATE_KEY), never here.
        NEXT_PUBLIC_VAPID_PUBLIC_KEY = 'BFqXRTDfQAUW_XnFCzSrFmrOMqGZ3V_aSh3RIYOY_cKmueZruD__smZz64dElfGzOOBIwsm1T11URuIa0AMbqh0'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install & Build') {
            steps {
                sh 'npm ci'
                // The Jenkins agent reuses the same workspace across builds (no cleanWs()),
                // so Next's persistent webpack cache at .next/cache survives checkout scm
                // (gitignored, untracked). NEXT_PUBLIC_* values are inlined via DefinePlugin
                // at compile time, and a stale cache entry from before a var existed (or
                // changed) can keep serving the old compiled module - the source didn't
                // change, only the env var did, so the cache doesn't know to invalidate.
                // Confirmed on grabitui-prod-1: NEXT_PUBLIC_GTM_ID/NEXT_PUBLIC_CLARITY_ID
                // shipped as a live process.env lookup instead of the literal string, so
                // both were silently undefined in the browser. Force a clean compile.
                //
                // Same reused-workspace problem bit .next/types: `checkout scm` only
                // touches tracked files, and .next/ is entirely gitignored, so a route
                // that existed when an EARLIER build (a different branch, or a commit
                // since removed) last ran `next build` here leaves its generated
                // .next/types/app/.../route.ts stub behind. The next build - on a commit
                // that never had that route - fails `tsc --noEmit` on a module that
                // doesn't exist in this checkout at all. Wipe both.
                sh 'rm -rf .next/cache .next/types'

                // Typecheck before build, not after: `next build` does its own type check but
                // only over the module graph it actually bundles, so a broken type in a file
                // nothing imports yet ships green. `tsc --noEmit` covers the whole project and
                // fails the build here, before anything is packaged or uploaded.
                //
                // No lint stage: this repo has no eslint dependency and `next lint` is
                // deprecated in Next 15. Adding one is a separate change - it needs an eslint
                // config first, and the existing code has never been linted.
                sh 'npm run typecheck'
                sh 'npm run build'
            }
        }

        stage('Package') {
            steps {
                sh '''
                    set -euo pipefail
                    rm -rf /tmp/grabitui-artifact
                    mkdir -p /tmp/grabitui-artifact
                    cp -r .next/standalone/. /tmp/grabitui-artifact/
                    mkdir -p /tmp/grabitui-artifact/.next
                    cp -r .next/static /tmp/grabitui-artifact/.next/static
                    cp -r public /tmp/grabitui-artifact/public
                    SHA=$(git rev-parse --short HEAD)
                    tar -czf "/tmp/grabitui-$SHA.tar.gz" -C /tmp/grabitui-artifact .
                    echo "$SHA" > /tmp/grabitui-sha.txt
                '''
            }
        }

        stage('Upload artifact') {
            steps {
                sh '''
                    set -euo pipefail
                    SHA=$(cat /tmp/grabitui-sha.txt)
                    aws s3 cp "/tmp/grabitui-$SHA.tar.gz" "$S3_PREFIX/grabitui-$SHA.tar.gz" --region "$AWS_REGION"
                '''
            }
        }

        stage('Sync deploy scripts') {
            steps {
                sh '''
                    set -euo pipefail
                    aws s3 cp deploy/deploy.sh "$S3_PREFIX/deploy.sh" --region "$AWS_REGION"
                    aws s3 cp deploy/rollback.sh "$S3_PREFIX/rollback.sh" --region "$AWS_REGION"
                    CMD_ID=$(aws ssm send-command \
                      --instance-ids "$TARGET_INSTANCE_ID" \
                      --document-name AWS-RunShellScript \
                      --parameters "commands=[\\"aws s3 cp $S3_PREFIX/deploy.sh /opt/grabitui/deploy.sh --region $AWS_REGION\\", \\"aws s3 cp $S3_PREFIX/rollback.sh /opt/grabitui/rollback.sh --region $AWS_REGION\\", \\"chmod +x /opt/grabitui/deploy.sh /opt/grabitui/rollback.sh\\"]" \
                      --region "$AWS_REGION" --query 'Command.CommandId' --output text)
                    for i in $(seq 1 15); do
                      STATUS=$(aws ssm get-command-invocation --command-id "$CMD_ID" --instance-id "$TARGET_INSTANCE_ID" --region "$AWS_REGION" --query Status --output text 2>/dev/null || echo Pending)
                      if [ "$STATUS" = "Success" ]; then exit 0; fi
                      if [ "$STATUS" = "Failed" ]; then
                        aws ssm get-command-invocation --command-id "$CMD_ID" --instance-id "$TARGET_INSTANCE_ID" --region "$AWS_REGION" --query StandardErrorContent --output text
                        exit 1
                      fi
                      sleep 5
                    done
                    exit 1
                '''
            }
        }

        stage('Deploy via SSM') {
            steps {
                sh '''
                    set -euo pipefail
                    SHA=$(cat /tmp/grabitui-sha.txt)
                    CMD_ID=$(aws ssm send-command \
                      --instance-ids "$TARGET_INSTANCE_ID" \
                      --document-name AWS-RunShellScript \
                      --parameters "commands=[\\"/opt/grabitui/deploy.sh $S3_PREFIX/grabitui-$SHA.tar.gz\\"]" \
                      --region "$AWS_REGION" --query 'Command.CommandId' --output text)
                    echo "SSM command: $CMD_ID"
                    for i in $(seq 1 30); do
                      QUERY_ERR=$(mktemp)
                      STATUS=$(aws ssm get-command-invocation --command-id "$CMD_ID" --instance-id "$TARGET_INSTANCE_ID" --region "$AWS_REGION" --query Status --output text 2>"$QUERY_ERR") || {
                        # Right after send-command, get-command-invocation can 404 briefly (expected) --
                        # but print the real error so a persistent permissions/config problem is visible
                        # instead of silently retrying 30 times as generic "Pending".
                        echo "query error (will retry): $(cat "$QUERY_ERR")"
                        STATUS=Pending
                      }
                      rm -f "$QUERY_ERR"
                      echo "status: $STATUS"
                      if [ "$STATUS" = "Success" ]; then exit 0; fi
                      if [ "$STATUS" = "Failed" ]; then
                        echo "--- stdout ---"
                        aws ssm get-command-invocation --command-id "$CMD_ID" --instance-id "$TARGET_INSTANCE_ID" --region "$AWS_REGION" --query StandardOutputContent --output text
                        echo "--- stderr ---"
                        aws ssm get-command-invocation --command-id "$CMD_ID" --instance-id "$TARGET_INSTANCE_ID" --region "$AWS_REGION" --query StandardErrorContent --output text
                        exit 1
                      fi
                      sleep 10
                    done
                    echo "TIMED OUT waiting for deploy"
                    exit 1
                '''
            }
        }

        stage('Tag Release') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'grabitui-github-pat', usernameVariable: 'GIT_USER', passwordVariable: 'GIT_TOKEN')]) {
                    sh '''
                        set -euo pipefail
                        PKG_VERSION=$(node -p "require('./package.json').version")
                        TAG="v${PKG_VERSION}-${BUILD_NUMBER}"
                        git tag "$TAG"
                        git push "https://${GIT_USER}:${GIT_TOKEN}@github.com/KineticTechno/grabitui.git" "$TAG"
                        echo "tagged: $TAG"
                    '''
                }
            }
        }
    }
}
