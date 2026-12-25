# Compare saved work without starting another build

Use the repository's `scripts/review.mjs` on private evidence supplied by the reviewer. It does not launch an agent, take screenshots or call a service. Keep the review folder outside installed skills, the builder's context and source control. Never feed preferred outputs back into an isolated attempt.

## Decide what is comparable

Before an authorized comparison, fix the prompt bytes, input assets, starting state, model, effort, CLI, permissions, initial data and capture conditions. Decide the hard outcomes, observation method and permitted interventions. Name the condition under study and record the actual package versions or digest. Do not discard failed or interrupted attempts. A paired result with another factor changed cannot establish which change caused a difference.

Use the same input fixture and test runner for user-visible behavior. Keep the first impression separate. For design quality, identify a strength worth preserving and the state that demonstrates it. Compare the strongest alternative and say what would reverse the choice. If independent review is available, show anonymous entries in balanced order without prior scores, preferences or builder commentary. Preserve disagreement and raw votes. Otherwise label the assessment as a self-review or a single known-version opinion. Do not infer a general winner from a single prompt.

For transfer, look across unrelated tasks and a constrained host where originality is not the goal. Keep holdout tasks private. Record outcomes separately for each task and configuration. Compare repeated attempts within one condition before attributing changes to a new skill.

## Prepare a private manifest

Use relative paths to real local evidence. Replace the two illustrative SHA-256 placeholders below with the digest of the actual user message and the digest of a sorted list of asset paths and content hashes. Identify the initial state, CLI including version, and capture conditions consistently. Give every attempt a separate ID.

```json
{
  "entries": [{
    "id":"sample-a",
    "condition":"collection revision A",
    "task":"filter a catalogue",
    "prompt":"replace with 64 hexadecimal characters",
    "assets":"replace with 64 hexadecimal characters",
    "model":"actual model", "effort":"actual setting", "cli":"actual client and version",
    "permissions":"local-only", "startState":"empty selection", "capture":"phone-default",
    "skills":[{"name":"component-systems","available":true,
      "readEvidence":"entry-receipt.json","useEvidence":"state-comparison.json",
      "contribution":"Verified focus return in both parents"}],
    "taskResult":{"status":"pass","evidence":"journey.json"},
    "visual":{"assessment":"single","observation":"The selected filters remain readable in the short view.",
              "evidence":"short.png"},
    "decisions":{"representation":"catalogue table","firstAction":"filter",
                 "motif":"print index","type":"tabular numbers","color":"warm gray"},
    "fixed":["firstAction"],
    "cost":{"seconds":180}
  }],
  "pairs":[]
}
```

Add another entry, then name the pair as `["sample-a","sample-b"]` inside `pairs`. Use the same task ID for matched attempts. Group repeated choices by consistent descriptive terms. Declare any choice required by the brief or host in `fixed`. Leave an unobserved choice out. Include the relevant skill names and availability explicitly. An empty skills array describes a control with none made available. A missing file-read receipt or contribution remains unknown.

Report `taskResult.status` as `pass`, `fail` or `unverified`. A claimed pass or failure needs evidence. For `visual.assessment` use `self`, `single`, `independent` or `unreviewed`. Only use `independent` when that actually happened. Use elapsed `seconds`, `input`, `cached` and `output` from comparable sources when available. Clients count tokens differently. Keep missing measures absent and avoid interpreting time as money.

## Read the result

```sh
node scripts/review.mjs /path/to/private/records.json
```

The report lists evidence hashes, availability, observed reads, declared contributions, task outcome and separate visual assessment. Check the underlying proof. A recorded file read cannot establish influence, and the script cannot verify causal attribution or reviewer independence. `comparisons` identifies changed controls. `reviewChoices` groups literal repeated decisions ignoring case and whitespace, with task identities for checking whether a product convention explains them. Inspect matched frames and behavior before drawing a conclusion. No repeat is a mandatory failure.

Exit 2 denotes invalid or incomplete evidence. Exit 0 denotes complete declared task and visual assessments, including recorded failures. This tool records evidence about the supplied results. It does not approve publication.
