const { Octokit } = require("@octokit/rest");
const fs = require("fs");
const path = require("path");

const TOKEN = "YOUR_GITHUB_TOKEN"; // User needs to provide this
const OWNER = "chhemasree2005-arch";
const REPO = "pharmacy";
const BRANCH = "main";

const octokit = new Octokit({ auth: TOKEN });

async function uploadFile(filePath, rootDir) {
    const content = fs.readFileSync(filePath, { encoding: "base64" });
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, "/");

    try {
        // Get file SHA if it exists
        let sha;
        try {
            const { data } = await octokit.repos.getContent({
                owner: OWNER,
                repo: REPO,
                path: relativePath,
                ref: BRANCH,
            });
            sha = data.sha;
        } catch (e) {
            // File doesn't exist yet
        }

        await octokit.repos.createOrUpdateFileContents({
            owner: OWNER,
            repo: REPO,
            path: relativePath,
            message: `Upload ${relativePath}`,
            content,
            sha,
            branch: BRANCH,
        });
        console.log(`✅ Uploaded: ${relativePath}`);
    } catch (error) {
        console.error(`❌ Failed: ${relativePath}`, error.message);
    }
}

async function uploadDir(dir, rootDir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            if (file !== "node_modules" && file !== ".git") {
                await uploadDir(fullPath, rootDir);
            }
        } else {
            await uploadFile(fullPath, rootDir);
        }
    }
}

const root = process.cwd();
uploadDir(root, root).then(() => console.log("Done!"));
