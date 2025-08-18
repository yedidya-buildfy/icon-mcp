import { z } from "zod";
import { spawn } from "child_process";
import { saveUserConfig, loadConfig } from "../lib/config.js";

const WEB_APP_URL = "https://web-app-icons-5n3ooevt9-yedidyas-projects-efd91480.vercel.app";

export function loginTool() {
  return [
    "login",
    {
      title: "Login to Icon MCP Service",
      description: "Authenticate with your Icon MCP account through the web interface to access premium features.",
      inputSchema: {
        action: z.enum(["login", "status", "plans", "logout"]).describe("Action to perform"),
        apiKey: z.string().optional().describe("API key (if you already have one)")
      }
    },
    async (input: any) => {
      const { action, apiKey } = input;

      switch (action) {
        case "login":
          if (apiKey) {
            return await handleApiKeyLogin(apiKey);
          } else {
            return await handleWebLogin();
          }
          
        case "status":
          return await handleStatus();
          
        case "plans":
          return await handlePlans();
          
        case "logout":
          return await handleLogout();
          
        default:
          throw new Error("Invalid action");
      }
    }
  ] as const;
}

async function handleWebLogin() {
  // Generate a unique session ID for this login attempt
  const sessionId = generateSessionId();
  const authUrl = `${WEB_APP_URL}/auth/mcp?session=${sessionId}`;
  
  // Open browser for authentication
  await openBrowser(authUrl);
  
  return {
    content: [{ 
      type: "text" as const, 
      text: `🔐 **Web Authentication Started**

**Steps to Complete Login:**

1. **Browser Opening**: A browser window should open automatically
   - If not, manually visit: ${authUrl}

2. **Login/Register**: Complete authentication in your browser
   - New users: Create account with email & password
   - Existing users: Login with your credentials

3. **Choose Plan**: Select your subscription tier
   - **Free**: 100 searches/month
   - **Pro**: Unlimited searches + AI generation ($9/month)
   - **Enterprise**: Everything + API access ($29/month)

4. **Automatic Setup**: Your API key will be saved automatically

**Session ID**: ${sessionId}

**Waiting for authentication...** 
Use \`login({action: "status"})\` to check if authentication completed.

**Trouble?** 
- Manual URL: ${authUrl}
- Support: support@icon-mcp.com` 
    }]
  };
}

async function handleApiKeyLogin(apiKey: string) {
  try {
    // Validate API key by making a test request
    const testResponse = await fetch(`${WEB_APP_URL}/api/usage`, {
      headers: {
        'X-API-Key': apiKey
      }
    });

    if (!testResponse.ok) {
      throw new Error("Invalid API key");
    }

    // Save the API key
    saveUserConfig({
      apiKey: apiKey,
      apiBase: WEB_APP_URL
    });

    return {
      content: [{ 
        type: "text" as const, 
        text: `✅ **API Key Saved Successfully!**

Your API key has been configured and validated.
You can now use all Icon MCP tools:

- \`search_icons({query: "home"})\` - Search icons
- \`generate_icons({subject: "cat"})\` - Generate custom icons
- \`fetch_icons({id: "heroicons:home", type: "iconify"})\` - Download icons
- \`whoami()\` - Check account status

**Next Steps:**
- Use \`login({action: "status"})\` to see your usage limits
- Use \`login({action: "plans"})\` to view available plans` 
      }]
    };
  } catch (error) {
    throw new Error(`API key validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function handleStatus() {
  try {
    const config = loadConfig();
    
    if (!config.apiKey) {
      return {
        content: [{ 
          type: "text" as const, 
          text: `❌ **Not Authenticated**

You need to login first. Use:
\`login({action: "login"})\` - Start web authentication
\`login({action: "login", apiKey: "your_key"})\` - Login with existing API key

**Need an account?** Visit: ${WEB_APP_URL}/register` 
        }]
      };
    }

    // Check status with the API
    const response = await fetch(`${WEB_APP_URL}/api/usage`, {
      headers: {
        'X-API-Key': config.apiKey
      }
    });

    if (!response.ok) {
      return {
        content: [{ 
          type: "text" as const, 
          text: `❌ **Authentication Invalid**

Your stored API key is no longer valid. Please login again:
\`login({action: "login"})\` - Reauthenticate` 
        }]
      };
    }

    const data = await response.json() as any;

    return {
      content: [{ 
        type: "text" as const, 
        text: `✅ **Authenticated & Active**

**Account:** ${data.apiKey?.name || 'Icon MCP User'}
**Plan:** ${getPlanFromLimits(data.apiKey?.limits)}
**Usage This Month:** ${data.usage?.today?.total || 0} requests

**Rate Limits:**
- Per Minute: ${data.rateLimits?.perMinute?.remaining}/${data.rateLimits?.perMinute?.limit} remaining
- Daily: ${data.rateLimits?.daily?.remaining}/${data.rateLimits?.daily?.limit} remaining

**Features Available:**
${data.apiKey?.permissions?.canSearch ? '✅' : '❌'} Icon Search
${data.apiKey?.permissions?.canGenerate ? '✅' : '❌'} AI Icon Generation
${data.apiKey?.permissions?.canDownload ? '✅' : '❌'} Icon Downloads

${data.rateLimits?.daily?.remaining < 100 ? '⚠️ Low daily quota remaining!' : ''}
${!data.apiKey?.permissions?.canGenerate ? '💡 Upgrade to Pro for AI generation!' : ''}` 
        }]
      };
  } catch (error) {
    return {
      content: [{ 
        type: "text" as const, 
        text: `❌ **Status Check Failed**

Error: ${error instanceof Error ? error.message : 'Unknown error'}

Try logging in again: \`login({action: "login"})\`` 
      }]
    };
  }
}

async function handlePlans() {
  return {
    content: [{ 
      type: "text" as const, 
      text: `💎 **Icon MCP Plans**

**🆓 FREE PLAN** - $0/month
- 100 icon searches per month
- SVG downloads only
- Community support
- Perfect for: Occasional use

**🚀 PRO PLAN** - $9/month  
- Unlimited icon searches
- 50 AI icon generations per month
- All formats: SVG, PNG, ICO
- Priority support
- Perfect for: Designers & developers

**🏢 ENTERPRISE PLAN** - $29/month
- Everything unlimited
- Custom icon generation
- Dedicated API access
- White-label options
- Premium support
- Perfect for: Teams & agencies

**🔗 Manage Subscription**
Visit: ${WEB_APP_URL}/account

**💳 Upgrade Now**
\`login({action: "login"})\` - Login and upgrade through web interface

**Questions?**
- Email: support@icon-mcp.com
- Documentation: https://github.com/yedidya-buildfy/icon-mcp` 
    }]
  };
}

async function handleLogout() {
  try {
    // Clear the saved configuration
    saveUserConfig({
      apiKey: undefined,
      apiBase: undefined
    });

    return {
      content: [{ 
        type: "text" as const, 
        text: `👋 **Logged Out Successfully**

Your API key has been removed from this device.

**To use Icon MCP again:**
\`login({action: "login"})\` - Start web authentication

Your account and subscription remain active. You can login again anytime.

**Manage Account**: ${WEB_APP_URL}/account` 
      }]
    };
  } catch (error) {
    throw new Error(`Logout failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Helper functions
function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

async function openBrowser(url: string): Promise<void> {
  const platform = process.platform;
  let command: string;
  let args: string[];

  switch (platform) {
    case 'darwin': // macOS
      command = 'open';
      args = [url];
      break;
    case 'win32': // Windows
      command = 'cmd';
      args = ['/c', 'start', url];
      break;
    default: // Linux and others
      command = 'xdg-open';
      args = [url];
      break;
  }

  try {
    spawn(command, args, { detached: true, stdio: 'ignore' });
  } catch (error) {
    // Browser opening failed, but that's okay
    console.log(`Could not open browser automatically. Please visit: ${url}`);
  }
}

function getPlanFromLimits(limits: any): string {
  if (!limits) return 'Unknown';
  
  if (limits.daily <= 100) return 'FREE';
  if (limits.daily <= 1000) return 'PRO';
  return 'ENTERPRISE';
}