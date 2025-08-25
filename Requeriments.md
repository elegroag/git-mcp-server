# **Descripción de proyecto**

- mcp-server-git: A git MCP server

- Overview
A Model Context Protocol server for Git repository interaction and automation. This server provides tools to read, search, and manipulate Git repositories via Large Language Models.

- Please note that mcp-server-git is currently in early development. The functionality and available tools are subject to change and expansion as we continue to develop and improve the server.

## Tools

### git_status

Shows the working tree status
Input:
repo_path (string): Path to Git repository
Returns: Current status of working directory as text output

### git_diff_unstaged

Shows changes in working directory not yet staged
Inputs:
repo_path (string): Path to Git repository
context_lines (number, optional): Number of context lines to show (default: 3)
Returns: Diff output of unstaged changes

### git_diff_staged

Shows changes that are staged for commit
Inputs:
repo_path (string): Path to Git repository
context_lines (number, optional): Number of context lines to show (default: 3)
Returns: Diff output of staged changes

### git_diff

Shows differences between branches or commits
Inputs:
repo_path (string): Path to Git repository
target (string): Target branch or commit to compare with
context_lines (number, optional): Number of context lines to show (default: 3)
Returns: Diff output comparing current state with target

### git_commit

Records changes to the repository
Inputs:
repo_path (string): Path to Git repository
message (string): Commit message
Returns: Confirmation with new commit hash

### git_add

Adds file contents to the staging area
Inputs:
repo_path (string): Path to Git repository
files (string[]): Array of file paths to stage
Returns: Confirmation of staged files

### git_reset

Unstages all staged changes
Input:
repo_path (string): Path to Git repository
Returns: Confirmation of reset operation

### git_log

Shows the commit logs
Inputs:
repo_path (string): Path to Git repository
max_count (number, optional): Maximum number of commits to show (default: 10)
Returns: Array of commit entries with hash, author, date, and message

### git_create_branch

Creates a new branch
Inputs:
repo_path (string): Path to Git repository
branch_name (string): Name of the new branch
start_point (string, optional): Starting point for the new branch
Returns: Confirmation of branch creation

### git_checkout

Switches branches
Inputs:
repo_path (string): Path to Git repository
branch_name (string): Name of branch to checkout
Returns: Confirmation of branch switch

### git_show

Shows the contents of a commit
Inputs:
repo_path (string): Path to Git repository
revision (string): The revision (commit hash, branch name, tag) to show
Returns: Contents of the specified commit

### git_init
Initializes a Git repository
Inputs:
repo_path (string): Path to directory to initialize git repo
Returns: Confirmation of repository initialization

### git_branch
List Git branches
Inputs:
repo_path (string): Path to the Git repository.
branch_type (string): Whether to list local branches ('local'), remote branches ('remote') or all branches('all').
contains (string, optional): The commit sha that branch should contain. Do not pass anything to this param if no commit sha is specified
not_contains (string, optional): The commit sha that branch should NOT contain. Do not pass anything to this param if no commit sha is specified
Returns: List of branches