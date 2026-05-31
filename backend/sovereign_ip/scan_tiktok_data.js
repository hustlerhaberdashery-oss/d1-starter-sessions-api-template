const fs = require('fs');

// INSTRUCTION: Point this to your actual file path in iCloud
// Example: '/Users/yourname/Documents/TikTok_Data/user_data.json'
const DATA_PATH = './user_data.json';

console.log("🔵 CEREBRO: INITIALIZING SCAN...");

try {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`File not found at ${DATA_PATH}`);
  }

  const rawData = fs.readFileSync(DATA_PATH, 'utf8');
  const data = JSON.parse(rawData);

  console.log("🟢 PAYLOAD DECRYPTED. ANALYZING SECTORS:\n");

  // 1. Scan for Uploaded Video Metadata
  const videos = data.Video?.Videos?.VideoList || [];
  console.log(`📹 UPLOADS DETECTED: ${videos.length}`);
  if (videos.length > 0) {
    console.log(`   First Upload: ${videos[videos.length - 1].Date}`);
    console.log(`   Last Upload:  ${videos[0].Date}`);
  }

  // 2. Scan for Intel (Direct Messages)
  const chatHistory = data.Direct_Messages?.ChatHistory?.ChatHistoryList || [];
  console.log(`\n💬 CONVERSATIONS FOUND: ${chatHistory.length}`);

  // 3. Scan for Community Data
  const comments = data.Comment?.Comments?.CommentsList || [];
  console.log(`🗣️ COMMENTS LOGGED:   ${comments.length}`);

  console.log("\n⚪️ SCAN COMPLETE. AWAITING DIRECTIVE.");

} catch (error) {
  console.error("🔴 SCAN FAILED:", error.message);
  console.log("   (Ensure the file path to 'user_data.json' is correct)");
}
