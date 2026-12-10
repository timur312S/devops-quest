"""Compile authored scenarios and existing original library into a reproducible 90-day edition."""
import json,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:json.loads((ROOT/p).read_text())
rows=read('src/curriculum/scenarios.json');blueprint=read('docs/curriculum/90-day-blueprint.json')
legacy=read('src/content.json');foundations=read('src/foundations.json');modules={x['id']:x for x in read('src/course.json')['lessons']}
questions={q['id']:q for q in legacy['questions']+foundations['questions']}
vocab={v['term'].lower():v for v in read('src/vocabulary.json')}
lessons=read('src/week/content.json')[:18]
chapters={x['number']:x for x in legacy['chapters']}
sourceurls={k:v['url'] for k,v in legacy['sources'].items()}
models=[]
overrides=read('src/curriculum/english-overrides.json')
mechanisms=read('src/curriculum/mechanisms.json')
def quiz(prompt,correct,wrong1,wrong2,why,n):
 options=[correct,wrong1,wrong2];a=n%3;options=options[-a:]+options[:-a] if a else options
 return dict(prompt=prompt,options=options,answer=a,why=why)
for r in rows:
 day=r['day'];m=modules[f'L{r["module"]:03}'];q=questions[r['qid']];b=blueprint['lessons'][day-1]
 first=next(iter(r['patch']));target=json.dumps(r['patch'][first],ensure_ascii=False)
 old=r['initial']
 for part in first.split('.'):
  old=old.get(part) if isinstance(old,dict) else None
 old=json.dumps(old,ensure_ascii=False)
 phase=next(p for p in blueprint['phases'] if p['startDay']<=day<=p['endDay'])
 chapter=chapters.get(q.get('chapter'),{})
 intros=chapter.get('intro',[])
 if not intros:intros=[m['explain']]
 bankq=lessons[0 if r['module'] in [7,8,9] else 10 if r['module'] in [10,11,12,13,14,15,20,21,22,23] else 9]['questions']
 selected=[copy.deepcopy(bankq[(day+1)%5]),copy.deepcopy(bankq[(day+3)%5])]
 for x in selected:x['prompt']='Повторение основы. '+x['prompt']
 qs=[quiz('Какое решение обосновано исходными наблюдениями?',r['reason'],'Достаточно успешного статуса предыдущего этапа без новой проверки.','Нужно сразу расширить все права и повторить без разбора.',r['explain'],day),
     quiz(f'Какое значение поля {first} соответствует условию этого сценария?',target,old,'"оставить без проверки"',r['reason'],day+1),
     quiz(r['variant'],r['variantAnswer'],'Да: исходное положительное наблюдение автоматически подтверждает и новое условие.','Нужно обязательно повторить прежнюю правку, не проверяя изменившиеся условия.',r['variantAnswer'],day+2),*selected]
 terms=[]
 names=m['terms']+[t for t in ['evidence','verify','constraint'] if t not in m['terms']]
 for name in names[:6]:
  v=vocab[name.lower()];terms.append(dict(en=v['term'],ru=v['ru'],example=v['example']))
 en=dict(en=q['en'],ru=q['ru'],answer=q['answer'],translation=q['translation'],logic=q['logic'],follow=[f[:2] for f in q['followups'][:2]])
 if str(day) in overrides:en=overrides[str(day)]
 if len(en['follow'])<2:en['follow'].append(['What would you verify next?','Что ты проверишь следующим шагом?'])
 source=chapter.get('sources',[])
 urls=[sourceurls[s] for s in source if s in sourceurls]
 urls += [x['url'] for x in blueprint['sources'] if x['id'] in phase['sourceIds'] and x['url'].startswith('https://')]
 if not urls:raise ValueError('Missing sources')
 # Explicitly a local configuration model, not an AWS/Kubernetes/Ansible execution claim.
 commands=[dict(code=f'node practice/cases/cli.mjs create {day}',purpose='Создать отдельный учебный JSON-файл. Terminal Mac, корень проекта; Node.js 24–26.',flags=f'create {day} выбирает сценарий; файл создаётся в новой временной папке, существующие проекты не перезаписываются.',expect='Напечатан путь к input.json с исходными данными. Это локальная модель, не вызов облака.',verify='Открой указанный файл в редакторе, сравни поля с условием и сохрани свою правку.'),
 dict(code=f'node practice/cases/cli.mjs check {day} INPUT_FILE',purpose='Проверить изменённую конфигурационную модель. INPUT_FILE замени точным путём из create.',flags='check проверяет заданные поля и неизменность остальных наблюдений. Ничего не исполняет из JSON и не вызывает provider API.',expect='PASS/FAIL по каждому условию. Exit 0 только при всех выполненных условиях, иначе 1.',verify=r['evidence']+' Внешняя среда этим checker не подтверждается.')]
 task=f'Исследуй сценарий дня {day} в редакторе ниже или создай его CLI-командой. Цель: {b["objective"]}. Начальные значения показаны как наблюдения. Измени только необходимые поля, проверь результат и объясни, почему правка обоснована. Сохрани: гипотеза → изменение → подтверждение → границы проверки. Не выдавай успех модели за выполнение действий в AWS/cluster.'
 body=[dict(title=r['term'],body=[r['definition'],r['explain']]),
       dict(title='Механизм и место в системе',body=[mechanisms.get(str(day),q['mechanism']),intros[day%len(intros)]]),
       dict(title='Разбираем наблюдения и доказательства',body=[r['reason'],r['evidence']+' Это целевое внешнее доказательство для реальной системы. В локальном сценарии проверяется только согласованность заданной модели. Если нужный runtime отсутствует, статус остаётся «не выполнено», а не PASS.'])]
 # No invented personal history: keep inherited samples labelled as hypothetical/training.
 en['logic']+=' Пример речи не является биографией читателя. Прошедшее время используй только после реально выполненной работы.'
 lesson=dict(day=day,title=b['title'],lead=b['objective']+'. Разберём механизм, конкретное условие и способ проверки.',goal=b['objective'],prerequisite=f'Предыдущие дни программы, особенно {", ".join(x.replace("day-", "день ") for x in b["prerequisites"])}. Для модели достаточно Node.js или браузера.',minutes='60–90 минут с практикой и английским',sections=body,
  diagram=dict(nodes=['Исходное наблюдение',r['term'][:42],'Ограниченное изменение','Проверяемый результат'],labels=['построить гипотезу','выбрать действие','повторить проверку'],caption=f'Рисунок дня {day}: логика диагностики, не физическая топология. {r["reason"]} Границы локальной модели и реального runtime различаются.'),
  example='Учебный сценарий: '+json.dumps(r['initial'],ensure_ascii=False)+'. '+r['reason']+' Проверять в реальной системе: '+r['evidence'],
  commands=commands,task=task,variant=r['variant'],solution='В локальной модели необходимые изменения: '+json.dumps(r['patch'],ensure_ascii=False)+'. '+r['reason']+' Новое условие: '+r['variantAnswer'],
  errors=[q['weak'],'Путать результат конфигурационного тренажёра с реальным runtime: называй источник наблюдения и оставшиеся проверки.'],questions=qs,english=en,words=terms,
  phrase='My current hypothesis is…; I would verify it by… — Моя текущая гипотеза…; я проверил бы её следующим образом… Назови конкретное наблюдение. Для своего выполненного lab используй In my local training project, I…',sources=list(dict.fromkeys(urls)))
 lessons.append(lesson)
 models.append(dict(day=day,title=r['term']+': сравни условия',choices=['Исходная конфигурация','Целевое условие'],results=[json.dumps(r['initial'],ensure_ascii=False)+' — '+r['reason'],json.dumps(r['patch'],ensure_ascii=False)+' — '+r['evidence']+' Это объяснение модели, не реальное исполнение.']))
assert len(lessons)==90 and [l['day'] for l in lessons]==list(range(1,91))
(ROOT/'src/week/content.json').write_text(json.dumps(lessons,ensure_ascii=False,indent=2)+'\n')
(ROOT/'src/curriculum/models.json').write_text(json.dumps(models,ensure_ascii=False,indent=2)+'\n')
print('Compiled',len(lessons),'lessons,',sum(len(l['questions']) for l in lessons),'checks and',sum(len(l['words']) for l in lessons),'vocabulary occurrences')

summary=[dict(day=l['day'],title=l['title'],answers=[q['answer'] for q in l['questions']]) for l in lessons]
(ROOT/'src/curriculum/lesson-index.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
chapter_dir=ROOT/'src/week/chapters';chapter_dir.mkdir(exist_ok=True)
for phase in blueprint['phases']:
 (chapter_dir/(phase['id']+'.json')).write_text(json.dumps([l for l in lessons if phase['startDay']<=l['day']<=phase['endDay']],ensure_ascii=False,indent=2)+'\n')
