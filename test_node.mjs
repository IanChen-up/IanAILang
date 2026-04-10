import pkg from 'youtube-transcript';
pkg.YoutubeTranscript.fetchTranscript('-qFcM4SVFa8').then(res => console.log(res.length)).catch(console.error);
