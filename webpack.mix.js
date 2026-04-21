const mix = require('laravel-mix');

mix.js('frontend/js/app.js', 'public/js')
    .sass('frontend/sass/app.scss', 'public/css')
    .options({
        processCssUrls: false,
        postCss: [require('tailwindcss')],
    })
    .copy('frontend/images', 'public/images')
    .copy('frontend/fonts', 'public/fonts')
    .copy('node_modules/bootstrap/dist/js/bootstrap.bundle.min.js', 'public/js/bootstrap.js')
    .copy('node_modules/chart.js/dist/chart.min.js', 'public/js/chart.js')
    .copy('node_modules/aos/dist/aos.js', 'public/js/aos.js')
    .copy('node_modules/aos/dist/aos.css', 'public/css/aos.css')
    .sourceMaps()
    .version();

if (mix.inProduction()) {
    mix.options({
        terser: {
            terserOptions: {
                compress: {
                    drop_console: true,
                },
            },
        },
    });
}
