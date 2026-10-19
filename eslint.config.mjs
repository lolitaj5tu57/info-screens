import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
    // General JavaScript rules
    {
        files: ["**/*.js"],
        plugins: {
            js,
        },
        extends: ["js/recommended"],
    },

    // Browser code
    {
        files: ["src/client/**/*.js"],
        languageOptions: {
            globals: {
                ...globals.browser,
            },
        },
    },

    // Node.js server code
    {
        files: ["src/server/**/*.js"],
        languageOptions: {
            globals: {
                ...globals.node,
            },
            sourceType: "commonjs",
        },
    },

    // Tests
    {
        files: ["tests/**/*.js"],
        languageOptions: {
            globals: {
                ...globals.node,
            },
            sourceType: "commonjs",
        },
    },
]);
