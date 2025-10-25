pushd storage/content

aws s3 sync --delete . s3://recurringdream-storage/content

popd