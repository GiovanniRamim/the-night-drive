module.exports = {
  basePath: '',
  frameworks: ['jasmine', '@angular-devkit/build-angular'],
  plugins: [
    require('karma-jasmine'),
    require('karma-chrome-launcher'),
    require('karma-jasmine-html-reporter'),
    require('karma-coverage'),
    require('@angular-devkit/build-angular/plugins/karma')
  ],
  client: {
    clearContext: false
  },
  jasmineHtmlReporter: {
    suppressAll: true
  },
  coverageReporter: {
    dir: require('path').join(__dirname, './coverage/the-night-drive'),
    subdir: '.',
    reporters: [
      { type: 'html' },
      { type: 'text-summary' }
    ]
  },
  reporters: ['progress', 'kjhtml'],
  port: 9876,
  colors: true,
  logLevel: 'INFO',
  autoWatch: true,
  browsers: ['Chrome'],
  singleRun: false,
  restartOnFileChange: true
};
