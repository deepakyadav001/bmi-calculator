# BMI Calculator (AWS: Elastic Beanstalk + EC2, DynamoDB, S3)

- `server.js`, `bmi.js`: Node.js/Express REST API (deploy to Elastic Beanstalk)
- `client/index.html`: web interface (host on S3 static website)
- `diagrams/`: UML and architecture figures for the report
- `npm test` runs unit tests; `npm start` runs the API locally on port 8080

Environment properties on Beanstalk: `TABLE_NAME=BMIRecords`, `AWS_REGION=us-east-1`.
