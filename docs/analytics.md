# Analytics events

PostHog runs only in production builds that have `NEXT_PUBLIC_POSTHOG_KEY`, and never for visitors who send Do Not Track or Global Privacy Control. It keeps its state in memory: no cookie, no local storage. A reload starts a new anonymous visitor, so unique visitors and retention are overcounted and undercounted respectively.

Settings live in `src/lib/analytics.ts`, page-wide listeners in `src/lib/analytics-listeners.ts`, and shared property helpers in `src/lib/analytics-props.ts`.

## Rules for new events

- Send slugs, counts, ranges and fixed words. Never send a file name, typed text, a result, a message from an error, or an exact file size.
- My desk promises that saved and recent tools stay in the browser, so saving a tool has no event.
- Prefer a shared seam (a hook or a page-wide listener) to tracking code in one tool.

## Properties on every event

| Property | Values |
| --- | --- |
| `page_type` | `home`, `catalog`, `tool`, `content` |
| `tool`, `category` | canonical tool and category slugs, on tool pages only |
| `tool_entry` | current tool route slug, including size and format presets; on tool pages only |
| `uses_network` | whether the tool contacts another server or peer, on tool pages only |
| `app_version` | version in `package.json` |
| `display_mode` | `browser`, `installed` |
| `device_tier` | `low`, `mid`, `high`, from cores and memory |
| `touch`, `prefers_dark`, `reduced_motion`, `metered` | true or false |
| `webgpu`, `cross_origin_isolated` | what the browser offers to heavy tools |

PostHog adds browser, operating system, screen size, language, country, referrer and `utm_*` values.

## Events

| Event | Sent when | Own properties |
| --- | --- | --- |
| `$pageview` | every route | |
| `tool_used` | first action in a tool, once per visit | `first_action`, `seconds_to_first_action` |
| `file_added` | files picked, dropped, pasted or handed over | `method`, `files`, `file_type`, `total_size` |
| `tool_work_started` | a tool starts work that would be lost by leaving | |
| `tool_work_ended` | that work stops, for any reason | `seconds`, `abandoned` |
| `batch_finished` | a file queue stops | `files`, `done`, `failed`, `cancelled` |
| `error_shown` | an error toast appears | |
| `file_downloaded` | a result is saved | `extension` |
| `result_copied` | a script copy succeeds | `kind` |
| `tool_started_over` | Start over is pressed | |
| `file_handed_off` | a file is carried to another tool | `to_tool` |
| `search_opened` | the search panel opens | |
| `search_result_opened` | a search result is chosen | `source`, `opened_tool`, `position`, `results` |
| `search_no_results` | a plain word finds nothing | `query` |
| `offline_download_started` | a model, engine or the offline pages start to download | `download` |
| `offline_download_finished` | that download stops | `download`, `outcome`, `size` |
| `github_link_clicked`, `sponsor_link_clicked` | a link to the repository or sponsor page | `placement` |
| `feedback_submitted` | the feedback form is answered | `kind`, `result` |
| `app_installed` | the site is installed as an app | |

PostHog also records clicks, rage clicks, dead clicks, heatmaps, web vitals, script errors and masked replays.

## Reading the numbers

- Group by `tool` for overall usage and by `tool_entry` to compare individual tool routes (for example, `pdf-compressor` and `compress-pdf-to-200kb`). This is the current route, not the first landing page of a session. Older events do not gain the new property retroactively; use their URL path when available.

- `tool_work_ended` does not mean success. Compare it with `error_shown`, `file_downloaded` and `result_copied` for the same tool. `batch_finished` is the only event with a real success count.
- Only tools that guard against leaving send the `tool_work_*` events. Instant tools do not.
- The offline download events are sent once per page load for the same download and outcome, because a failed background save retries by itself.
- `error_shown` counts toasts. An error written inside the tool is not counted.
- `$web_vitals` was missing before the release that added this page, because the SDK needed a different bundled file.
- Events from localhost and `*.pages.dev` are marked as test users. Turn on "Filter out internal and test users" in a PostHog insight to leave them out.
