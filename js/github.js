const githubUsername = "PAMARTHILVSIVANAGESWARARAO";
const githubApi = `https://api.github.com/users/${githubUsername}`;
const githubStatus = document.getElementById("github-status");
const githubRepositories = document.getElementById("github-repositories");
const githubFollowers = document.getElementById("github-followers");
const githubFollowersStatus = document.getElementById("github-followers-status");

async function fetchGitHubJson(url) {
    const response = await fetch(url, {
        headers: { Accept: "application/vnd.github+json" }
    });

    if (!response.ok) {
        throw new Error(`GitHub returned ${response.status} ${response.statusText}`.trim());
    }

    return response.json();
}

function updateGitHubProfile(profile) {
    document.getElementById("github-name").textContent = profile.name || profile.login;
    document.getElementById("github-profile-link").textContent = `@${profile.login}`;
    document.getElementById("github-bio").textContent = profile.bio || "No bio provided.";
    document.getElementById("github-location").textContent = profile.location || "Location not provided.";
    document.getElementById("github-availability-text").textContent = profile.hireable
        ? "Open to opportunities"
        : "Not currently marked as hireable";
    document.getElementById("github-repo-count").textContent = profile.public_repos;
    document.getElementById("github-follower-count").textContent = profile.followers;
    document.getElementById("github-following-count").textContent = profile.following;

    const blogLink = document.getElementById("github-blog-link");
    if (typeof profile.blog === "string" && /^https?:\/\//i.test(profile.blog)) {
        blogLink.href = profile.blog;
    } else {
        blogLink.hidden = true;
    }

    if (typeof profile.avatar_url === "string" &&
        profile.avatar_url.startsWith("https://avatars.githubusercontent.com/")) {
        document.getElementById("github-avatar").src = profile.avatar_url;
    }
}

function createRepositoryCard(repository, index) {
    const ownerAndName = repository.full_name.split("/");
    if (ownerAndName.length !== 2 || ownerAndName.some(part => !part)) {
        return null;
    }

    const item = document.createElement("a");
    item.className = "github-repo-item padd-15";
    item.href = `https://github.com/${ownerAndName.map(encodeURIComponent).join("/")}`;
    item.target = "_blank";
    item.rel = "noopener noreferrer";
    item.setAttribute("aria-label", `Open ${repository.full_name} on GitHub`);

    const card = document.createElement("article");
    card.className = "github-repo-card";

    const heading = document.createElement("div");
    heading.className = "github-repo-heading";

    const title = document.createElement("h4");
    title.textContent = repository.name;

    const number = document.createElement("span");
    number.className = "github-repo-number";
    number.textContent = `#${String(index + 1).padStart(2, "0")}`;
    heading.append(title, number);

    const description = document.createElement("p");
    description.textContent = repository.description || "No description provided.";

    const metadata = document.createElement("div");
    metadata.className = "github-repo-meta";
    const details = [
        ["fa-solid fa-circle github-language-dot", repository.language || "Other"],
        ["fa-regular fa-star", `${repository.stargazers_count} stars`],
        ["fa-solid fa-code-fork", `${repository.forks_count} forks`],
        ["fa-regular fa-clock", `Updated ${formatGitHubDate(repository.updated_at)}`]
    ];

    for (const [iconClass, detail] of details) {
        const detailElement = document.createElement("span");
        const icon = document.createElement("i");
        icon.className = iconClass;
        icon.setAttribute("aria-hidden", "true");
        const text = document.createElement("span");
        text.textContent = detail;
        detailElement.append(icon, text);
        metadata.append(detailElement);
    }

    card.append(heading, description, metadata);
    item.append(card);
    return item;
}

function formatGitHubDate(date) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
        return "recently";
    }

    return parsedDate.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function updateGitHubRepositories(repositories) {
    const fragment = document.createDocumentFragment();

    repositories.forEach((repository, index) => {
        const card = createRepositoryCard(repository, index);
        if (card) {
            fragment.append(card);
        }
    });

    githubRepositories.replaceChildren(fragment);
}

function createFollowerCard(follower) {
    if (!follower.login) {
        return null;
    }

    const card = document.createElement("a");
    card.className = "github-follower-card";
    card.href = `https://github.com/${encodeURIComponent(follower.login)}`;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const avatar = document.createElement("img");
    avatar.alt = `${follower.login}'s profile`;
    avatar.loading = "lazy";
    avatar.decoding = "async";
    if (typeof follower.avatar_url === "string" &&
        follower.avatar_url.startsWith("https://avatars.githubusercontent.com/")) {
        avatar.src = follower.avatar_url;
    }

    const name = document.createElement("span");
    name.textContent = follower.login;
    card.append(avatar, name);
    return card;
}

function updateGitHubFollowers(followers) {
    const fragment = document.createDocumentFragment();

    for (const follower of followers) {
        const card = createFollowerCard(follower);
        if (card) {
            fragment.append(card);
        }
    }

    githubFollowers.replaceChildren(fragment);
    githubFollowersStatus.textContent = followers.length
        ? `Showing ${followers.length} follower${followers.length === 1 ? "" : "s"}`
        : "No public followers to show yet.";
}

async function loadGitHubData() {
    const [profileResult, repositoriesResult, followersResult] = await Promise.allSettled([
        fetchGitHubJson(githubApi),
        fetchGitHubJson(`${githubApi}/repos?per_page=100&sort=updated`),
        fetchGitHubJson(`${githubApi}/followers?per_page=100`)
    ]);

    const failures = [];

    if (profileResult.status === "fulfilled") {
        updateGitHubProfile(profileResult.value);
    } else {
        failures.push(`profile: ${profileResult.reason.message}`);
    }

    if (repositoriesResult.status === "fulfilled") {
        updateGitHubRepositories(repositoriesResult.value);
    } else {
        failures.push(`repositories: ${repositoriesResult.reason.message}`);
    }

    if (followersResult.status === "fulfilled") {
        updateGitHubFollowers(followersResult.value);
    } else {
        githubFollowersStatus.textContent =
            `Could not load followers: ${followersResult.reason.message}`;
    }

    if (failures.length) {
        githubStatus.textContent = `Could not refresh GitHub ${failures.join("; ")}. Showing available profile details.`;
        return;
    }

    githubStatus.textContent = `Showing ${repositoriesResult.value.length} public repositories, refreshed from GitHub.`;
}

loadGitHubData();
