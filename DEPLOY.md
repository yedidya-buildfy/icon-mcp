# 🚀 Complete Deployment Instructions

## **Step 1: Deploy Web App to Vercel**

```bash
cd /Users/yedidya/Desktop/aicon-mcp-zodfixed/icon_search_app

# Install Vercel CLI (if not installed)
npm install -g vercel

# Login to Vercel
vercel login

# Deploy to production
vercel --prod
```

**After deployment, set these environment variables in Vercel dashboard:**

Go to your project → Settings → Environment Variables:

```
RUNWARE_API_KEY=your_runware_api_key_here
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key_here
NODE_ENV=production
```

**Test your API:**
```bash
curl https://your-project-name.vercel.app/api/usage
# Should return 401 (missing API key) - this means it's working!
```

---

## **Step 2: Setup Database**

1. **Run migrations in Supabase SQL Editor** (copy from `.md/ADMIN_SETUP_SOLUTION.md`)
2. **Create admin user and API keys**
3. **Test API with a real key:**
```bash
curl -H "X-API-Key: your_api_key" https://your-project-name.vercel.app/api/usage
```

---

## **Step 3: Publish MCP Server**

### **3.1: Prepare for Publishing**

```bash
cd /Users/yedidya/Desktop/aicon-mcp-zodfixed

# Build the TypeScript
npm run build

# Update package.json with your GitHub username
# Replace "your-username" with your actual GitHub username in package.json
```

### **3.2: Publish to GitHub**

```bash
# Initialize git (if not already done)
git init
git add .
git commit -m "Release Aicon MCP v0.4.0"

# Create repo on GitHub: https://github.com/new
# Name it: aicon-mcp

# Add remote and push
git remote add origin https://github.com/YOUR_USERNAME/aicon-mcp.git
git branch -M main
git push -u origin main
```

### **3.3: Publish to npm (Make it installable)**

```bash
# Login to npm
npm login

# Publish (this makes it installable via npm install -g aicon-mcp)
npm publish
```

---

## **Step 4: User Installation Instructions**

After publishing, users can install your MCP server like this:

### **For End Users:**

```bash
# Install the MCP server globally
npm install -g aicon-mcp

# Configure with your API
mkdir -p ~/.aicon
echo '{"apiKey":"USER_API_KEY","apiBase":"https://your-project.vercel.app"}' > ~/.aicon/config.json
```

### **For Claude Desktop Integration:**

Add to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "aicon": {
      "command": "aicon",
      "args": []
    }
  }
}
```

---

## **Step 5: Create API Keys for Users**

1. Go to: `https://your-project-name.vercel.app/api-admin.html`
2. Login with admin credentials
3. Create API keys for each user
4. Give users their API keys to configure in `~/.aicon/config.json`

---

## **Step 6: Test Everything**

### **Test the full workflow:**

1. **User installs MCP:**
   ```bash
   npm install -g aicon-mcp
   ```

2. **User configures API key:**
   ```bash
   echo '{"apiKey":"test_key","apiBase":"https://your-api.vercel.app"}' > ~/.aicon/config.json
   ```

3. **User uses in Claude Desktop** to search and generate icons

---

## **📋 Checklist**

- [ ] Web app deployed to Vercel
- [ ] Environment variables set in Vercel
- [ ] Database migrations run
- [ ] Admin user created
- [ ] API keys generated and tested
- [ ] MCP server built (`npm run build`)
- [ ] GitHub repo created and code pushed
- [ ] npm package published
- [ ] Installation instructions shared with users
- [ ] End-to-end test completed

---

## **🎉 You're Done!**

Your users can now:
1. **Install**: `npm install -g aicon-mcp`
2. **Configure**: Add their API key to `~/.aicon/config.json`
3. **Use**: Search and generate icons in Claude Desktop

**Your Architecture:**
```
[Claude Desktop] → [MCP Server] → [Your Vercel API] → [Iconify + Runware]
```