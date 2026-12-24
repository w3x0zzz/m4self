import {initial,buildAiPrompt} from '../../core.js';
import {writeFileSync} from 'node:fs';
const state=initial();
state.settings.profile={name:'Тест',focus:'study',goal:'',style:'brief'};
const history=[{role:'user',text:'Я хочу подготовиться к экзамену.'},{role:'assistant',text:'Можем начать с плана подготовки.'}];
writeFileSync(process.argv[2],buildAiPrompt(state,'Назови два конкретных шага подготовки к экзамену.',true,history,'auto'));
