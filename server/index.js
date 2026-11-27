// Standard modules
const fs = require("fs");
const http = require("http");
const path = require("path");

// My modules
const getFileContent = require("./file-loader");
const convertMarkdown = require("./markdown");

// MIME types
const mime = {
    css:  "text/css",
    htm:  "text/html",
    html: "text/html",
    js:   "text/javascript",
    mjs:  "text/javascript",
    png:  "image/png",
    svg:  "image/svg+xml"
};

// List of file extensions to pass through unchanged
const passThrough = [ "css", "dxf", "gif", "htm", "html", "jpg",
                      "js", "mjs", "pdf", "png", "svg" ];

// Configuration object to collect runtime info in one place
const config = {
    server: {
        port: 8080
    },
    host: {
    }
};

// Use the current directory as the base of the http server
config.host.root = process.cwd();

// Work out where to look for system content
config.host.share = __dirname.replace(path.sep + "server", "");

// Convert a URL into a file path
const getFilePath = (url, config) => {

    return config.host.root + (path.sep === "/" ? url : url.replace(/\//g, path.sep));
};

// Write the content of a file to the response
const writeContent = (content, res) => {

    res.statusCode = 200;
    res.write(content);
    res.end();
};

// Function to run an http server
const startServer = config => {

    http.createServer(async (req, res) => {

        // Log the request
        console.log(new Date().toISOString() + " " + req.method + " " + req.url);

        // We'll need the file extension for working out what to do
        const parsedUrl = path.parse(req.url);
        const extension = parsedUrl.ext.replace(/^\./, "");

        // Check for favicon
        if (req.url === "/favicon.ico") {
            const filepath = config.host.share + path.sep + "content" + path.sep + "favicon.ico";
            console.log(filepath);
            writeContent(getFileContent(filepath, config.host.root), res);
            return;
        }

        // Check whether this is a system file
        if (/^\/system\//.test(req.url)) {

            let filepath = req.url;
            filepath = filepath.replace(/^\/system\/lib\//, config.host.share + path.sep + "lib" + path.sep);
            filepath = filepath.replace(/^\/system\/content\//, config.host.share + path.sep + "content" + path.sep);
            filepath = filepath.replace(/^\/system\/icons\//, config.host.share + path.sep + "icons" + path.sep);
            filepath = filepath.replace(/^\/system\/plugins\//, config.host.share + path.sep + "plugins" + path.sep);
            res.setHeader("Content-Type", mime[extension] || "text/plain");
            writeContent(getFileContent(filepath, config.host.root), res);
            return;
        }

        // Work out which file this is and get its content
        const filepath = getFilePath(req.url, config);
        let content = getFileContent(filepath, config);
        if (!content) {

            console.error("ERROR File not found: " + filepath);
            res.statusCode = 404;
            res.statusMessage = "File not found";
            res.write(res.statusCode + " " + res.statusMessage);
            res.end();
            return;
        }

        // Check whether we need to do any markdown processing
        let mimeType = mime[extension] || "text/plain";
        if (!passThrough.includes(extension)) {

            content = convertMarkdown(content, parsedUrl, filepath, config);
            mimeType = "text/html";
        }

        // Send back the content
        const statusCode = 200;
        res.writeHead(statusCode, { "Content-Type": mimeType });
        res.write(content);
        res.end();
    }).listen(config.server.port, () => {

        console.log("Server is running on port " + config.server.port);
    });
};

startServer(config);
