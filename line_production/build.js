const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const command = args[0];

const publicDir = path.join(__dirname, 'public');
const distDir = path.join(__dirname, 'dist');

// Ensure dist directory exists
if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
}

function copyFiles() {
    console.log('Copying files to dist...');
    
    // Copy public files
    const publicFiles = ['index.html', 'style.css', 'app.js'];
    publicFiles.forEach(file => {
        const src = path.join(publicDir, file);
        const dest = path.join(distDir, file);
        if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
            console.log(`✓ Copied ${file}`);
        }
    });
    
    console.log('✓ Files copied successfully');
}

function minifyFiles() {
    console.log('Minifying files...');
    
    // Simple minification (remove comments and extra whitespace)
    const filesToMinify = [
        { src: path.join(publicDir, 'style.css'), dest: path.join(distDir, 'style.min.css') },
        { src: path.join(publicDir, 'app.js'), dest: path.join(distDir, 'app.min.js') }
    ];
    
    filesToMinify.forEach(({ src, dest }) => {
        if (fs.existsSync(src)) {
            let content = fs.readFileSync(src, 'utf8');
            
            // Remove comments
            if (src.endsWith('.css')) {
                content = content.replace(/\/\*[\s\S]*?\*\//g, '');
            } else if (src.endsWith('.js')) {
                content = content.replace(/\/\*[\s\S]*?\*\//g, '');
                content = content.replace(/\/\/.*/g, '');
            }
            
            // Remove extra whitespace
            content = content.replace(/\s+/g, ' ');
            content = content.replace(/\s*([{}:;,])\s*/g, '$1');
            content = content.trim();
            
            fs.writeFileSync(dest, content);
            console.log(`✓ Minified ${path.basename(src)} -> ${path.basename(dest)}`);
        }
    });
    
    // Update HTML to use minified files
    const htmlPath = path.join(distDir, 'index.html');
    if (fs.existsSync(htmlPath)) {
        let html = fs.readFileSync(htmlPath, 'utf8');
        html = html.replace('style.css', 'style.min.css');
        html = html.replace('app.js', 'app.min.js');
        fs.writeFileSync(htmlPath, html);
        console.log('✓ Updated HTML to use minified files');
    }
    
    console.log('✓ Minification completed');
}

// Main execution
if (command === 'copy') {
    copyFiles();
} else if (command === 'minify') {
    if (!fs.existsSync(distDir)) {
        copyFiles();
    }
    minifyFiles();
} else {
    console.log('Usage: node build.js [copy|minify]');
    console.log('  copy    - Copy files to dist directory');
    console.log('  minify  - Minify CSS and JS files');
}






