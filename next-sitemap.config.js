/** @type {import('next-sitemap').IConfig} */
const config = {
  siteUrl: new URL(process.env.PUBLIC_SITE_URL ?? "https://cmartinezs.github.io").origin,
  generateRobotsTxt: true,
  trailingSlash: true,
  outDir: "./out",
  robotsTxtOptions: {
    policies: [{ userAgent: "*", allow: "/" }],
  },
};

export default config;
