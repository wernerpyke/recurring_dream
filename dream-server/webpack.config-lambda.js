const path = require('path')

// VERY IMPORTANT - for Lambda do not use node-externals
// const nodeExternals = require('webpack-node-externals')

module.exports = {
  entry: ['./src/lambda.js'],
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'lambda.js'
  },
  target: 'node',
  externals: [
    { 'aws-sdk': 'commonjs aws-sdk' }
  ],
  devtool: 'inline-source-map',
  module: {
    rules: [
      {
        test: /\.(js)$/,
        loader: 'babel-loader',
        exclude: [/node_modules/]
      }
    ]
  }
}
