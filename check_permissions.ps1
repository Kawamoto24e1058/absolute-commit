# Check active account
$account = gcloud config get-value account
Write-Host "Checking permissions for: $account"

# Get IAM policy for the project
$project = "absolute-commit-83c07"
gcloud projects get-iam-policy $project --flatten="bindings[].members" --format="table(bindings.role)" --filter="bindings.members:$account"

# Check specifically for Cloud Scheduler Admin or Owner roles
Write-Host "`nLook for 'roles/cloudscheduler.admin' or 'roles/owner' or 'roles/editor' in the output above."
