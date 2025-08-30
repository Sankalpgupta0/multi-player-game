# Deployment Guide

This guide will help you deploy your multiplayer quiz game to various hosting platforms.

## Prerequisites

- Node.js 16+ installed
- Git repository set up
- Account on a hosting platform

## Option 1: Deploy to Render (Recommended - Free Tier)

### Backend Deployment

1. **Create Render Account**
   - Go to [render.com](https://render.com)
   - Sign up with GitHub

2. **Deploy Backend**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Configure:
     - **Name**: `quiz-game-backend`
     - **Root Directory**: `backend`
     - **Runtime**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
     - **Environment Variables**:
       - `NODE_ENV`: `production`
       - `PORT`: `10000` (Render's default)

3. **Get Backend URL**
   - Note your backend URL (e.g., `https://quiz-game-backend.onrender.com`)

### Frontend Deployment

1. **Deploy Frontend**
   - Click "New +" → "Static Site"
   - Connect your GitHub repository
   - Configure:
     - **Name**: `quiz-game-frontend`
     - **Root Directory**: `frontend`
     - **Build Command**: `npm install && npm run build`
     - **Publish Directory**: `build`

2. **Update Backend URL**
   - In your frontend code, update the Socket.IO connection to use your backend URL
   - Or set an environment variable

## Option 2: Deploy to Railway

### Backend Deployment

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Deploy Backend**
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository
   - Set root directory to `backend`
   - Railway will auto-detect Node.js

3. **Environment Variables**
   - `NODE_ENV`: `production`
   - `PORT`: Railway will set this automatically

### Frontend Deployment

1. **Deploy Frontend**
   - Create another service for frontend
   - Set root directory to `frontend`
   - Build command: `npm install && npm run build`
   - Output directory: `build`

## Option 3: Deploy to Heroku

### Backend Deployment

1. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   ```

2. **Create Heroku App**
   ```bash
   heroku create quiz-game-backend
   ```

3. **Deploy Backend**
   ```bash
   cd backend
   git init
   git add .
   git commit -m "Initial commit"
   heroku git:remote -a quiz-game-backend
   git push heroku main
   ```

### Frontend Deployment

1. **Deploy to Netlify**
   - Go to [netlify.com](https://netlify.com)
   - Connect your GitHub repository
   - Set build directory to `frontend/build`

## Option 4: Deploy to Vercel

### Full-Stack Deployment

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Deploy**
   ```bash
   vercel
   ```

3. **Configure**
   - Set backend directory as API routes
   - Set frontend as static files

## Environment Variables

Set these in your hosting platform:

```bash
NODE_ENV=production
PORT=10000  # or your platform's default
```

## CORS Configuration

Update your backend CORS settings for production:

```javascript
app.use(cors({
  origin: ['https://your-frontend-domain.com', 'http://localhost:3000'],
  credentials: true
}));
```

## SSL/HTTPS

Most platforms provide free SSL certificates:
- **Render**: Automatic
- **Railway**: Automatic
- **Heroku**: Automatic
- **Vercel**: Automatic

## Custom Domain

1. **Add Custom Domain** in your hosting platform
2. **Update DNS Records** with your domain provider
3. **Update CORS** settings with your domain

## Monitoring & Logs

- **Render**: Built-in logging
- **Railway**: Built-in logging
- **Heroku**: `heroku logs --tail`
- **Vercel**: Built-in analytics

## Troubleshooting

### Common Issues

1. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are in package.json

2. **CORS Errors**
   - Update CORS origin settings
   - Check frontend-backend URL configuration

3. **Socket.IO Connection Issues**
   - Verify backend URL in frontend
   - Check if platform supports WebSockets

4. **Port Issues**
   - Use platform's PORT environment variable
   - Don't hardcode port numbers

### Performance Tips

1. **Enable Compression**
   ```javascript
   const compression = require('compression');
   app.use(compression());
   ```

2. **Cache Static Files**
   ```javascript
   app.use(express.static('build', { maxAge: '1d' }));
   ```

3. **Database Optimization** (if using MongoDB)
   - Add indexes for frequently queried fields
   - Use connection pooling

## Cost Estimation

### Free Tiers
- **Render**: 750 hours/month free
- **Railway**: $5 credit/month
- **Heroku**: Sleeps after 30 min inactivity
- **Vercel**: 100GB bandwidth/month

### Paid Plans
- **Render**: $7/month for always-on
- **Railway**: Pay-as-you-use
- **Heroku**: $7/month basic dyno
- **Vercel**: $20/month pro plan

## Security Considerations

1. **Environment Variables**
   - Never commit secrets to Git
   - Use platform's secret management

2. **Rate Limiting**
   ```javascript
   const rateLimit = require('express-rate-limit');
   app.use(rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: 100 // limit each IP to 100 requests per windowMs
   }));
   ```

3. **Input Validation**
   - Sanitize all user inputs
   - Validate room codes and player names

## Support

If you encounter issues:
1. Check platform-specific documentation
2. Review error logs
3. Test locally first
4. Check platform status pages

## Next Steps

After deployment:
1. Test all game functionality
2. Monitor performance and errors
3. Set up custom domain (optional)
4. Configure monitoring and alerts
5. Plan for scaling if needed
