import crypto from 'node:crypto';
import path from 'node:path';

/**
 * Compute Git blob SHA-1 hash matching `git hash-object`.
 */
export function computeGitBlobSha(buffer) {
  const header = Buffer.from(`blob ${buffer.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(header).update(buffer).digest('hex');
}

async function githubRequest(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'pubgsiam-netlify-sync',
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    signal: options.signal || AbortSignal.timeout(30000)
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_) {}

  if (!res.ok) {
    const msg = json?.message || text || `HTTP ${res.status}`;
    throw new Error(`GitHub API ${options.method || 'GET'} ${url} failed (${res.status}): ${msg}`);
  }
  return json;
}

/**
 * Commit a single UTF-8 file directly to GitHub via the Git Data API (supports up to 100 MB).
 */
export async function commitFileToGitHub({
  token,
  owner,
  repo,
  branch = 'main',
  filePath,
  contentString,
  commitMessage
}) {
  const buf = Buffer.from(contentString, 'utf8');
  const localBlobSha = computeGitBlobSha(buf);
  const apiBase = `https://api.github.com/repos/${owner}/${repo}`;

  // 1. Check current file blob SHA in directory listing to skip no-op commits
  const dirPath = path.posix.dirname(filePath);
  const fileName = path.posix.basename(filePath);
  try {
    const dirEntries = await githubRequest(
      `${apiBase}/contents/${dirPath}?ref=${encodeURIComponent(branch)}`,
      token
    );
    if (Array.isArray(dirEntries)) {
      const existing = dirEntries.find((e) => e.name === fileName);
      if (existing && existing.sha === localBlobSha) {
        return { skipped: true, reason: 'unchanged', sha: localBlobSha, bytes: buf.length };
      }
    }
  } catch (err) {
    // Non-fatal: continue with commit flow if directory listing lookup failed
    console.warn('[githubCommit] Pre-check directory SHA failed:', err.message);
  }

  // 2. Get HEAD commit and base tree
  const refData = await githubRequest(`${apiBase}/git/ref/heads/${encodeURIComponent(branch)}`, token);
  const headSha = refData.object.sha;
  const commitData = await githubRequest(`${apiBase}/git/commits/${headSha}`, token);
  const baseTreeSha = commitData.tree.sha;

  // 3. Create new blob from base64 payload (up to 100 MB supported)
  const blobData = await githubRequest(`${apiBase}/git/blobs`, token, {
    method: 'POST',
    body: JSON.stringify({
      content: buf.toString('base64'),
      encoding: 'base64'
    }),
    signal: AbortSignal.timeout(120000)
  });

  // 4. Create tree pointing filePath -> new blob
  const treeData = await githubRequest(`${apiBase}/git/trees`, token, {
    method: 'POST',
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: [
        {
          path: filePath,
          mode: '100644',
          type: 'blob',
          sha: blobData.sha
        }
      ]
    })
  });

  // 5. Create commit and fast-forward branch ref
  const newCommit = await githubRequest(`${apiBase}/git/commits`, token, {
    method: 'POST',
    body: JSON.stringify({
      message: commitMessage,
      tree: treeData.sha,
      parents: [headSha]
    })
  });

  await githubRequest(`${apiBase}/git/refs/heads/${encodeURIComponent(branch)}`, token, {
    method: 'PATCH',
    body: JSON.stringify({
      sha: newCommit.sha,
      force: false
    })
  });

  return {
    committed: true,
    commitSha: newCommit.sha,
    blobSha: blobData.sha,
    bytes: buf.length
  };
}
