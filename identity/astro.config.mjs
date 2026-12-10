import { defineConfig } from 'astro/config';
export default defineConfig({site:process.env.PUBLIC_SITE_URL ?? 'https://cmartinezs.github.io',publicDir:'../public',output:'static',trailingSlash:'always',build:{format:'directory'}});
