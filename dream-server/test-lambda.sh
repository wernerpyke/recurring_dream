# curl https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/games | json_pp

# curl https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/players/new | json_pp

# curl https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/players/274-223-305/state/the-sleeping-hotel | json_pp

# curl -X POST -H 'Content-Type: application/json' -d '{"dreams":[{"tag":"into-the-pool","available":false},{"tag":"lunch-in-the-city","available":false},{"tag":"walk-in-the-park","available":false}],"chapters":[{"tag":"chapter1","available":true,"read":false},{"tag":"chapter2","available":false,"read":false}],"inventory":[{"tag":"mother","title":"A young girl","narration":["She seems to be no more than eleven or twelve years old; perhaps even younger."]}],"state":[]}' https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/players/274-223-305/state/the-sleeping-hotel | json_pp

# curl -X DELETE https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/players/274-223-305/state/the-sleeping-hotel | json_pp

curl https://oknd4vu4wl.execute-api.us-east-2.amazonaws.com/default/games/the-new-guy/dreams/conference-room | json_pp

