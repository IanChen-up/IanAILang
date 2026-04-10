const { YoutubeTranscript } = require('youtube-transcript');
YoutubeTranscript.fetchTranscript('-qFcM4SVFa8').then(res => console.log(res.length)).catch(console.error);
