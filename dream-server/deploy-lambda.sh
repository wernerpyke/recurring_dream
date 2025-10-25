npm run lambda-build

pushd dist

zip lambda.zip lambda.js

aws lambda update-function-code --function-name getGames --zip-file fileb://lambda.zip
aws lambda update-function-code --function-name getPlayers --zip-file fileb://lambda.zip

rm lambda.zip

popd