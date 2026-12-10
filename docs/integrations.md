# Integration guide

Use this guide to choose how to connect an AI client, app, device, or
collector and verify the first record, event, or sample.

| What you’re connecting | How to connect | What to verify |
| --- | --- | --- |
| AI client | Connect to `/mcp` with an authorized identity. [First MCP record walkthrough](first-record.md) | Write a synthetic record and read back the same record ID from the authorized MCP session. |
| Device or gateway | Register or claim a source. Use its token to send events to `/ingest/v1/events` or samples to `/ingest/v1/series`. [Device setup](generic-event-ingestion.md#connect-a-device-or-gateway) · [Sample upload](generic-event-ingestion.md#send-samples-over-http) | Query the expected event or sample using the authorized MCP session. If an event has been accepted but is still queued, check again after processing. |
| App, provider, or scheduled collector | Authorize upstream access, then normalize data in the external client. Use a managed connection to reconcile records owned by that source, or use an authorized MCP client to submit normalized records. [Background runtime](generic-event-ingestion.md#connect-a-background-runtime) · [Google Calendar example](../example/google-calendar.md) | Read the record back in MCP. For an upstream update, verify that the existing record was revised and that a retry produces no duplicate. |
| File export or broker | Convert file exports into registered records or samples. Run protocol and broker adapters in the external source environment and submit events or samples over HTTP. [Normalized imports](generic-event-ingestion.md#submit-agent-normalized-source-records) · [External adapters](generic-event-ingestion.md#connect-an-external-adapter) | Check that the imported values and timestamps match the input and that retrying the same input produces no duplicates. |

## Before connecting

1. Start the server and check gateway health. Configure HTTPS for remote MCP clients. [Local startup](runtime.md#local-startup)
2. Configure the linked identity, domain access, and client consent for MCP. For source-authenticated HTTP, provision a source scoped to the intended subject, domain, and types. [MCP authorization](../services/watch-tower-api/openfga/README.md) · [Source registration and claims](generic-event-ingestion.md#connect-a-device-or-gateway)
3. Choose an existing type or register one that matches the data. Use a revisioned record for an entry that may be corrected, an event for an immutable occurrence, or a series for timestamped measurements. [Type registration](generic-event-ingestion.md#register-a-type)

## Verify the connection

Send one synthetic entry with a known timestamp and keep its identifier or
retry key. Read it back through an authorized MCP session for the intended
user and check the domain, type, timestamp, and values. For a collector, keep
the upstream identifier stable across retries and revisions. When the first
read returns no data, check the source scope, the MCP client's read consent,
and the query's time range. [Data and permissions](data-and-permissions.md)
