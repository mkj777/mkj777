// Holt nur öffentliche Daten. Private Repos tauchen weder mit Namen noch mit Zahlen auf,
// außer in der Jahressumme, die GitHub auf dem Profil ohnehin öffentlich zeigt.
async function gql(token, query, variables, tries = 3) {
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "profile-readme" },
      body: JSON.stringify({ query, variables }),
    });
    const body = await res.json();
    if (!res.ok || body.errors) throw new Error(`GitHub API: ${JSON.stringify(body.errors ?? body)}`);
    return body.data;
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((done) => setTimeout(done, 2000));
    return gql(token, query, variables, tries - 1);
  }
}

export const DAYS = 30;
export const isoDay = (d) => new Date(d).toISOString().slice(0, 10);

export async function loadData({ user, projects }, token = process.env.GITHUB_TOKEN) {
  if (!token) throw new Error("GITHUB_TOKEN fehlt. Lokal: GITHUB_TOKEN=$(gh auth token) pnpm build");
  const { user: u } = await gql(
    token,
    `query($user:String!){ user(login:$user){ id contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`,
    { user },
  );
  const calendar = u.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((w) => w.contributionDays).map((d) => ({ date: d.date, count: d.contributionCount }));
  const window = days.slice(-DAYS).map((d) => d.date);
  const since = `${window[0]}T00:00:00Z`;

  const repos = {};
  for (const { repo } of projects) {
    if (!repo) continue;
    const perDay = Object.fromEntries(window.map((d) => [d, 0]));
    let cursor = null, info;
    do {
      const { repository: r } = await gql(
        token,
        `query($user:String!,$repo:String!,$since:GitTimestamp!,$cursor:String,$id:ID!){ repository(owner:$user,name:$repo){
          isPrivate pushedAt primaryLanguage{name}
          languages(first:8,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}
          releases(first:1,orderBy:{field:CREATED_AT,direction:DESC}){nodes{tagName publishedAt isDraft}}
          defaultBranchRef{target{... on Commit{ committedDate history(first:100,since:$since,after:$cursor,author:{id:$id}){totalCount pageInfo{hasNextPage endCursor} nodes{committedDate}}}}}
        }}`,
        { user, repo, since, cursor, id: u.id },
      );
      if (!r || r.isPrivate) throw new Error(`${repo} ist privat oder fehlt und darf nicht ins öffentliche Profil.`);
      info = r;
      const h = r.defaultBranchRef.target.history;
      for (const c of h.nodes) if (isoDay(c.committedDate) in perDay) perDay[isoDay(c.committedDate)]++;
      cursor = h.pageInfo.hasNextPage ? h.pageInfo.endCursor : null;
    } while (cursor);
    const release = info.releases.nodes.find((n) => !n.isDraft);
    repos[repo] = {
      language: info.primaryLanguage?.name,
      languages: info.languages.edges.map((e) => ({ name: e.node.name, size: e.size })),
      release: release && { tag: release.tagName, date: release.publishedAt },
      lastCommit: info.defaultBranchRef.target.committedDate,
      commits: Object.values(perDay),
    };
  }
  return { today: window.at(-1), total: calendar.totalContributions, days, repos };
}
