#!/bin/bash

for ((i=1; i<=20; i++)); do
  TS=$(date +%s%N)
  echo "Pushing log #$i at timestamp $TS"
  curl -s -X POST "http://localhost:3100/loki/api/v1/push" \
    -H "Content-Type: application/json" \
    -d "{
      \"streams\": [
        {
          \"stream\": {
            \"app\": \"bash-script\",
            \"env\": \"TESTING\"
          },
          \"values\": [
            [ \"$TS\", \"Log from bash script #$i\" ]
          ]
        }
      ]
    }"
  sleep 1
done
