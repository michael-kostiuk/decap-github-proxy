require('dotenv').config();
const express = require('express');

const app = express();

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || 'YOUR_GITHUB_CLIENT_ID';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || 'YOUR_GITHUB_CLIENT_SECRET';

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/auth', (req, res) => {
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    scope: 'repo',
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
});

app.get('/callback', async (req, res) => {
  const { code, error, error_description } = req.query;
  
  if (error) {
    const errorHtml = `
      <!DOCTYPE html>
      <html>
      <head><title>Auth Error</title></head>
      <body>
        <script>
          window.opener.postMessage(
            'authorization:github:error:${JSON.stringify({ error: error_description || error })}',
            '*'
          );
          window.close();
        </script>
        <p>Authentication failed: ${error_description || error}</p>
      </body>
      </html>
    `;
    return res.send(errorHtml);
  }
  
  if (!code) {
    return res.status(400).send('Missing authorization code');
  }
  
  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code: code,
      }),
    });
    
    const tokenData = await tokenResponse.json();
    
    if (tokenData.error) {
      console.error('GitHub OAuth error:', tokenData);
      const errorHtml = `
        <!DOCTYPE html>
        <html>
        <head><title>Auth Error</title></head>
        <body>
          <script>
            window.opener.postMessage(
              'authorization:github:error:${JSON.stringify({ error: tokenData.error })}',
              '*'
            );
            window.close();
          </script>
          <p>Authentication failed: ${tokenData.error}</p>
        </body>
        </html>
      `;
      return res.send(errorHtml);
    }
    
    const content = {
      token: tokenData.access_token,
      provider: 'github',
    };
    
    const successHtml = `
      <!DOCTYPE html>
      <html>
      <head><title>Auth Success</title></head>
      <body>
        <script>
          (function() {
            window.opener.postMessage(
              'authorization:github:success:${JSON.stringify(content)}',
              '*'
            );
          })();
        </script>
        <p>Authentication successful. You can close this window.</p>
      </body>
      </html>
    `;
    
    res.send(successHtml);
    
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Authentication failed');
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`OAuth proxy server running on port ${PORT}`);
});
