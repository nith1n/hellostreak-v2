// Every page with content in code, by name. A page's name is its document id in the CMS, and its
// URL is in PAGE_URLS (urls.ts).
import { about } from "./about";
import { contact } from "./contact";
import { docs } from "./docs";
import { home } from "./home";

const pages = { home, docs, about, contact };

export default pages;
