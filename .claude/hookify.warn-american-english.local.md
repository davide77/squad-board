---
name: warn-american-english
enabled: true
event: file
action: warn
conditions:
  - field: file_path
    operator: regex_match
    pattern: /src/constants/.*\.ts$|\.mdx?$
  - field: content
    operator: regex_match
    pattern: (?<![-_$."])\b((?<!mini-)soccer|cleats?|colou?r(?<!colour)s?|colored|favorites?|behaviors?|centered|centers?|defense|gray|canceled|canceling|traveling|traveled|mom|moms|vacation|catalog|(organiz|customiz|recogniz|prioritiz|optimiz|minimiz|maximiz|personaliz|finaliz|summariz|apologiz|realiz|categoriz|memoriz|visualiz|analyz|authoriz|utiliz)(e|es|ed|er|ers|ing|ation|ations))\b
---

**Possible American English.** Gafferboard is written in UK English: colour, centre, favourite, organise, customise, analyse, behaviour, defence, grey, cancelled, travelling, catalogue. Football not soccer, boots not cleats, mum not mom, holiday not vacation.

Names fixed by code or a standard keep their spelling (CSS `color` and `center`, the `color()` accessor, API fields, schema.org types such as `Organization`, the FA's own "Mini-Soccer"). If the match is one of those, carry on.
