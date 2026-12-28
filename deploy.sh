#!/bin/bash
set -euo pipefail

ECR_REGION="eu-central-1"
ECR_REGISTRY="037721735321.dkr.ecr.eu-central-1.amazonaws.com"
ECR_URI="$ECR_REGISTRY/tene-front"
IMAGE_TAG="arm64"
DISTRIBUTION_ID="ESRI8TQXJCQCB"

aws ecr get-login-password --region $ECR_REGION --profile tene | docker login --username AWS --password-stdin $ECR_REGISTRY

docker build --platform linux/arm64 -t tene-front:$IMAGE_TAG .
docker tag tene-front:$IMAGE_TAG $ECR_URI:$IMAGE_TAG
docker push $ECR_URI:$IMAGE_TAG

ssh tene-front './pull.sh'

aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths '/*' --profile tene --query 'Invalidation.Status' --output text
