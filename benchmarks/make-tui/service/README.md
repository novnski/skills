# Local chat API

Start an isolated synthetic backend with `python3 server.py slack` or `python3 server.py discord`. It prints its loopback base URL, serves until interrupted, and keeps state in memory for its lifetime. Optional `--case review` changes the data. Use the default case for development. No tokens, public services, external apps or real messages are involved.

* GET /state returns the entire current JSON state. It includes product, me, people, groups, rooms and messages. IDs are opaque strings. A room belongs to a group. A direct conversation has kind dm. Voice rooms carry presence only. A read-only text room has writable false. Each room lists unread message IDs. Mentions contain user IDs.
* POST /messages accepts a JSON object with room, text and optional parent (an existing message ID in that room). Returns the created message and status 201. In Slack a reply belongs in the thread under the root. In Discord a reply references its parent in the channel. Top-level messages have null parent. The server does not fabricate mentions from free text.
* POST /read accepts room and clears that room's unread list. Returns the updated room. Clients choose when to acknowledge reading.
* Failures are non-2xx with an error string. Re-fetch state to see other clients' writes. No live stream or background polling is required. Voice calling, real authentication and uploads are outside scope.

No UI or design guidance is supplied. Implement the requested product experience using this service as its only backend. Do not change the service.
