# After the Quickstart: working outline and handoff

**Paused for reader feedback after Chapter 3.** The revised examples passed on Python 3.12 and 3.13. The four pages passed Chromium and WebKit checks. The open question is pacing: does Chapter 2 make a convincing case for the executor without introducing too much at once?

Read [AGENTS.md](AGENTS.md) for the writing and review criteria, then [the local draft](index.html). Wait for JP's reading feedback before extending the study. No further chapters are agreed.

JP can teach the Weaviate API. The goal is to open an unfamiliar production file, predict what a change will do and decide how to test it. Two earlier editions introduced too many concepts together. One also made the reader learn a second, miniature SDK. Keep the problem-first progression JP liked in *Architecture Patterns with Python*, but work inside the actual client.

## Study I: The executor

The three local chapters follow `client.collections.exists("Article")`:

1. [Who decides what's true?](who-decides/index.html) Giving a 500 to `resp` produces `False`. Giving it to the client raises `UnexpectedStatusCodeError`. Which code gets the first look?
2. [Who calls `resp`?](who-calls-resp/index.html) `resp(get())` works until `get()` returns a coroutine. Compare two implementations with one executor that calls `resp` when the reply is ready.
3. [How does `path` get there?](how-path-gets-there/index.html) Requiring `path` breaks `fetch_objects`, which passes `request`. Derive `**kwargs`, try the real executor and distinguish the two callbacks named `resp`.

**Possible next step, not agreed:** finish the study with a maintenance exercise. In [the SDK's test](https://github.com/weaviate/weaviate-python-client/blob/8c540052039a4966aabc537fbe9b06d289076013/mock_tests/test_collection.py#L592-L610), which assertion would catch the right exception carrying the wrong status? The status assertion is inside `pytest.raises`, after the call that raises. Let the reader predict which lines execute before showing the fix. If Chapter 2 felt rushed, revise it first. There's no obligation to cover `ParamSpec`, overloads or every executor branch here.

## Proposed later studies

These are candidate questions, not a fixed sequence or a public table of contents. Pick one operation per study. Keep `Article` with a text `title` where it fits.

- **Client construction:** With `connect_to_local()`, who opens the connection, and who closes it if the body of a `with` block raises?
- **Collection handles:** What does `client.collections.use("Article")` construct before any request? What do two handles share?
- **Queries:** Follow `articles.query.fetch_objects(return_properties=["title"])` into the request. Use [PR #2333](https://github.com/weaviate/weaviate-python-client/pull/2333) to investigate why a tuple used to behave differently.
- **Data models:** Follow one `articles.data.insert(...)` call. Which parts of the input become the outgoing object, and where does the returned UUID come from?
- **Transports:** Follow `articles.data.exists(uuid)`. Which HTTP replies mean "absent", and which must reach the caller as errors?
- **Batching:** Follow one `batch.add_object(...)` through a failed request. When can the caller see the failure, and how can they identify the input?

Use testing and maintenance throughout. End a study with a real change or regression the reader can now judge, rather than switching to an unrelated bug to introduce a new topic.

## Resuming work

- The reset is local and uncommitted. The old pages deleted since `92d0d0a` were retired deliberately. Don't restore them or add the book to the repository root index. Commit or publish only when explicitly asked.
- The SDK checkout at `~/code/weaviate/weaviate-python-client` is read-only and may be ahead of the book. Inspect the pin, not the checkout's `HEAD`:

  ```sh
  sdk=~/code/weaviate/weaviate-python-client
  pin=8c540052039a4966aabc537fbe9b06d289076013
  git -C "$sdk" show "$pin:weaviate/connect/executor.py"
  ```

- Edit the chapter HTML directly. Reuse `book.css`, `book.js`, `contents.css` and `art/plates/`. Keep temporary probes in the repository's `.scratch/` and remove them afterwards.
- See [Run the examples](index.html#examples). Test the rendered listings, including deliberate errors. For Study I, `httpx.MockTransport` let us check both clients with 200, 404 and 500 without a database. Check links, mobile code wrapping and no-JavaScript reading before handing back the draft.

## Keep this handoff current

Update this file after each agreed decision, draft, review or verification that changes what the next agent needs to know. Before pausing, make sure the opening checkpoint says what's done, what's unverified or blocked, and what to do next, including when to wait for JP. Move drafted material out of the proposed outline and link to it. Replace stale guidance rather than appending a session log. Keep tentative work out of [the contents](index.html#contents).
