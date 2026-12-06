# Link report

Method: curl, follow redirects, iPhone Safari User-Agent, 10 s timeout, 12 in parallel (`scripts/check-links.sh`). Only 404/410 count as dead. 403 means the site refuses scripts and is kept.

{"total_urls": 97, "ok_200": 83, "blocked_403": 10, "dead_404": 0, "errors_not_404": 4}

| Status | Class | URL | Used in |
|---|---|---|---|
| 403 | blocked (403 to scripts) | https://www.nytimes.com/2017/03/06/us/politics/supreme-court-repeat-sex-offenders.html | J013 secondary_source_urls, source-6 url |
| 403 | blocked (403 to scripts) | https://www.nytimes.com/2020/10/29/us/politics/kavanaugh-vermont.html | J030 secondary_source_urls |
| 403 | blocked (403 to scripts) | https://www.forbes.com/sites/theapothecary/2023/07/10/do-black-physicians-double-the-survival-odds-of-black-newborns/ | J034 secondary_source_urls |
| 403 | blocked (403 to scripts) | https://law.justia.com/cases/federal/appellate-courts/ca7/14-3316/14-3316-2015-08-19.html | J038 primary_source_url |
| 403 | blocked (403 to scripts) | https://law.justia.com/cases/federal/appellate-courts/ca7/13-2115/13-2115-2014-03-18.html | J039 primary_source_url |
| 403 | blocked (403 to scripts) | https://law.justia.com/cases/federal/appellate-courts/ca7/13-2899/13-2899-2014-04-14.html | J040 primary_source_url |
| 403 | blocked (403 to scripts) | https://www.politico.com/blogs/media/2013/10/scalia-canceled-subscription-to-shrilly-liberal-washington-post-174423 | J044 secondary_source_urls |
| 403 | blocked (403 to scripts) | https://www.politico.com/news/2025/07/22/u-s-olympic-committee-transgender00468845 | J050 secondary_source_urls |
| 403 | blocked (403 to scripts) | https://www.nytimes.com/2014/09/02/us/politics/the-dubious-sources-of-some-supreme-court-facts.html | source-3 url |
| 403 | blocked (403 to scripts) | https://www.nytimes.com/2007/01/29/technology/29wikipedia.html | source-8 url |
| ERR60 | error (not 404; connection reset or TLS error, unverified) | https://digitalcommons.law.yale.edu/yjolt/vol12/iss1/1 | source-9 url |
| ERR92 | error (not 404; connection reset or TLS error, unverified) | https://www.washingtonpost.com/politics/2022/01/08/sotomayors-false-claim-that-over-100000-children-are-serious-condition-with-covid/ | J032 secondary_source_urls |
| ERR92 | error (not 404; connection reset or TLS error, unverified) | https://www.washingtonpost.com/health/2023/04/13/abortion-pill-safety/ | J043 secondary_source_urls, source-25 url |
| ERR92 | error (not 404; connection reset or TLS error, unverified) | https://www.washingtonpost.com/investigations/interactive/2022/police-shootings-mental-health-calls/ | J048 secondary_source_urls |

All other URLs returned 200.
