const { YoutubeTranscript } = require('youtube-transcript');
YoutubeTranscript.fetchTranscript('-qFcM4SVFa8').then(console.log).catch(console.error);
