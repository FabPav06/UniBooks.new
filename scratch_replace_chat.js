const fs = require('fs');

let file = 'c:/Users/claud/OneDrive/Unibooks/Unibooks/app/chat.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace(/import \{ fs \} from '\.\.\/theme';/g, "import { fs, InteractiveButton } from '../theme';");
content = content.replace(/<TouchableOpacity/g, '<InteractiveButton');
content = content.replace(/<\/TouchableOpacity>/g, '</InteractiveButton>');

fs.writeFileSync(file, content);
console.log('Fatto chat');
