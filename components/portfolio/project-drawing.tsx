// Line drawings for the client engagements. One per `visual` in content.ts, shared by the text version's cards and
// the hangar's task cards. They draw in the current text colour.
export function ProjectDrawing({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 480 300" aria-hidden="true" fill="none" className="project-drawing">
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
        {type === "evtol" ? (
          <g>
            <path d="M70 208H406M105 223H377" opacity=".25" />
            <path d="M152 153C172 123 218 122 270 136L325 168 363 178 355 189H183L130 174 152 153Z" fill="currentColor" fillOpacity=".05" />
            <path d="M207 135L199 162H291L265 142M233 134V162M196 183L181 207M305 184L320 207M150 155L133 109M167 153L199 104M288 155L303 109M312 164L359 123M104 109H164M169 104H229M273 109H333M329 123H389" />
            <ellipse cx="133" cy="109" rx="38" ry="6" />
            <ellipse cx="199" cy="104" rx="38" ry="6" />
            <ellipse cx="303" cy="109" rx="38" ry="6" />
            <ellipse cx="359" cy="123" rx="38" ry="6" />
            <path d="M120 242H368M120 236V248M368 236V248" opacity=".35" />
          </g>
        ) : type === "engine" ? (
          <g>
            <ellipse cx="173" cy="149" rx="69" ry="88" />
            <ellipse cx="173" cy="149" rx="54" ry="72" />
            <ellipse cx="173" cy="149" rx="14" ry="20" />
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M173 127Q187 101 180 79" transform={`rotate(${i * 30} 173 149)`} />
            ))}
            <path d="M173 61L331 81Q373 98 373 149Q373 200 331 217L173 237M226 63Q283 148 226 233M262 71Q316 149 262 229M302 78Q344 149 302 222" />
            <path d="M284 61V36H370M302 237V262H382M85 149H45" opacity=".5" />
            <circle cx="370" cy="36" r="3" />
            <circle cx="382" cy="262" r="3" />
          </g>
        ) : type === "mro" ? (
          // an airliner in the bay, on its gear, with a work stand at the nose and the hangar roof overhead
          <g>
            <path d="M52 236H428M92 250H388" opacity=".25" />
            <path d="M60 236V86L240 46 420 86V236M60 86H420M150 66V86M240 46V86M330 66V86" opacity=".3" />
            <path d="M104 176C96 170 98 160 110 152C128 140 150 136 176 136H332L392 96H410L384 142C392 148 394 156 388 162C380 170 362 176 340 176H104Z" fill="currentColor" fillOpacity=".05" />
            <path d="M112 152L126 146 140 146 134 154ZM160 150H330" />
            <path d="M160 150H330" strokeDasharray="2 7" strokeWidth="3" opacity=".55" />
            <path d="M216 170L196 186H262L286 170M206 186C204 196 210 204 226 204H250C262 204 266 196 262 186M146 176V210M300 176V210" />
            <circle cx="146" cy="217" r="7" /><circle cx="294" cy="217" r="7" /><circle cx="308" cy="217" r="7" />
            <path d="M70 236V168H100V236M70 168L58 236M70 190H100M70 212H100M100 168H118" />
            <path d="M356 236L368 204H392L404 236M362 220H398" opacity=".6" />
          </g>
        ) : type === "defense" ? (
          // a delta-wing aircraft seen from above, inside its servicing circle
          <g>
            <circle cx="240" cy="152" r="118" strokeDasharray="5 6" opacity=".3" />
            <path d="M240 34V22M240 282V270M122 152H110M370 152H358" opacity=".4" />
            <path d="M240 52C248 70 252 96 252 122V216L246 240H234L228 216V122C228 96 232 70 240 52Z" fill="currentColor" fillOpacity=".05" />
            <path d="M252 130L352 208V222L252 206M228 130L128 208V222L228 206M250 216L284 242V250L246 240M230 216L196 242V250L234 240" />
            <ellipse cx="240" cy="98" rx="6" ry="17" />
            <path d="M240 122V200M276 172L296 187M204 172L184 187" opacity=".5" />
            <path d="M388 78H430M388 92H420M388 106H430M50 198H92M60 212H92M50 226H92" opacity=".35" />
          </g>
        ) : type === "migration" ? (
          // four regional sources feeding one system
          <g>
            {[66, 122, 178, 234].map(y => (
              <g key={y}>
                <ellipse cx="92" cy={y - 9} rx="26" ry="7" />
                <path d={`M66 ${y - 9}V${y + 9}A26 7 0 0 0 118 ${y + 9}V${y - 9}`} />
                <path d={`M118 ${y}H${y < 150 ? 176 : 164}V${y < 150 ? 140 : 160}H232`} />
              </g>
            ))}
            <circle cx="176" cy="140" r="3" /><circle cx="164" cy="160" r="3" />
            <rect x="232" y="122" width="62" height="56" rx="5" fill="currentColor" fillOpacity=".05" />
            <path d="M246 140H280M246 150H272M246 160H264M294 150H336M328 143L336 150 328 157" />
            <ellipse cx="384" cy="104" rx="42" ry="11" />
            <path d="M342 104V196A42 11 0 0 0 426 196V104M342 135A42 11 0 0 0 426 135M342 166A42 11 0 0 0 426 166" />
          </g>
        ) : type === "audit" ? (
          // dealer scores against a threshold, with the ones that fall short picked out
          <g>
            <path d="M92 56V238H408" />
            <path d="M92 132H408" strokeDasharray="6 5" opacity=".6" />
            {[[112, 126], [154, 158], [196, 66], [238, 140], [280, 52], [322, 170], [364, 112]].map(([x, h]) => (
              <rect key={x} x={x} y={238 - h} width="26" height={h} fill="currentColor" fillOpacity={h < 106 ? 0 : 0.05} />
            ))}
            <circle cx="209" cy="158" r="5" /><circle cx="293" cy="172" r="5" />
            <circle cx="293" cy="206" r="36" fill="currentColor" fillOpacity=".04" />
            <path d="M319 231L350 262" strokeWidth="3" />
            <path d="M84 132H92M84 86H92M84 178H92" opacity=".5" />
          </g>
        ) : type === "ai" ? (
          // a question, an answer, and the knowledge behind it
          <g>
            <path d="M74 66H250A10 10 0 0 1 260 76V132A10 10 0 0 1 250 142H120L96 164V142H74A10 10 0 0 1 64 132V76A10 10 0 0 1 74 66Z" />
            <path d="M84 90H236M84 104H214M84 118H180" opacity=".6" />
            <path d="M230 168H406A10 10 0 0 1 416 178V234A10 10 0 0 1 406 244H384V266L360 244H230A10 10 0 0 1 220 234V178A10 10 0 0 1 230 168Z" fill="currentColor" fillOpacity=".05" />
            <circle cx="262" cy="206" r="5" /><circle cx="284" cy="206" r="5" /><circle cx="306" cy="206" r="5" />
            <path d="M340 196H396M340 210H384M340 224H372" opacity=".6" />
            <circle cx="350" cy="80" r="8" /><circle cx="398" cy="60" r="6" /><circle cx="404" cy="112" r="6" /><circle cx="312" cy="112" r="6" />
            <path d="M357 77L393 62M356 85L399 109M343 85L317 108M350 88V168" />
          </g>
        ) : (
          <g>
            <rect x="198" y="109" width="91" height="81" rx="5" fill="currentColor" fillOpacity=".05" />
            <rect x="60" y="57" width="66" height="46" rx="3" />
            <rect x="60" y="202" width="66" height="46" rx="3" />
            <rect x="356" y="57" width="66" height="46" rx="3" />
            <rect x="356" y="202" width="66" height="46" rx="3" />
            <path d="M126 80H158V133H198M126 225H158V165H198M289 133H324V80H356M289 165H324V225H356M221 135H267M221 148H257M221 161H248" />
            <circle cx="158" cy="133" r="3" />
            <circle cx="324" cy="165" r="3" />
          </g>
        )}
      </g>
    </svg>
  );
}
