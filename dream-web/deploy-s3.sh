pushd dist

rm *.js

popd

npm run build

pushd dist

cp ../src/manifest.json .

aws s3 sync --delete . s3://buckename  --acl public-read

popd
