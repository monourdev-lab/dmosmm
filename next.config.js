const withNextIntl = require('next-intl/plugin')();

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable asset prefix for tunneled access
  assetPrefix: process.env.NODE_ENV === 'production' ? undefined : undefined,
  // Ensure assets work with tunnels
  trailingSlash: false,
  
  // Redirects configuration
  async redirects() {
    return [];
  },
  
  
  // Webpack configuration to handle cache errors gracefully
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Configure webpack cache with better error handling
      config.cache = {
        type: 'filesystem',
        buildDependencies: {
          config: [__filename],
        },
        // Add cache version to invalidate cache when needed
        version: process.env.NODE_ENV || 'development',
      };
      
      // Add custom cache error handling
      config.infrastructureLogging = {
        level: 'warn',
      };
    }

    // Service Worker configuration
    if (!isServer) {
      // Ensure service workers are handled correctly
      config.resolve.alias = {
        ...config.resolve.alias,
      };
      
      // Handle service worker imports
      config.module.rules.push({
        test: /\.worker\.(js|ts)$/,
        use: {
          loader: 'worker-loader',
          options: {
            name: 'static/[hash].worker.js',
            publicPath: '/_next/static/',
          },
        },
      });
    }
    
    return config;
  },
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: '**.shutterstock.com',
      },
      {
        protocol: 'https',
        hostname: '**.freepik.com',
      },
      {
        protocol: 'https',
        hostname: '**.pexels.com',
      },
      {
        protocol: 'https',
        hostname: '**.vecteezy.com',
      },
      {
        protocol: 'https',
        hostname: '**.envato.com',
      },
      {
        protocol: 'https',
        hostname: 'elements.envato.com',
      },
      {
        protocol: 'https',
        hostname: 'logo.clearbit.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.clearbit.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.worldvectorlogo.com',
      },
      {
        protocol: 'https',
        hostname: 'assets-global.website-files.com',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
      },
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Handle image loading errors gracefully
    minimumCacheTTL: 60,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'ngrok-skip-browser-warning',
            value: 'true',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/proxy/:path*',
        destination: 'https://api.example.com/:path*',
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);
