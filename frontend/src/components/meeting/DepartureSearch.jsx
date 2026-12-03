import { useId, useState, useEffect } from "react";
import TextInput from "../common/TextInput.jsx";
import Icon from "../common/Icon.jsx";
import { searchDeparturePlaces } from "../../data/departurePlaces.js";

export default function DepartureSearch({
  person,
  value,
  onSelect,
  searchPlaces,
  disabled = false,
}) {
  const id = useId();
  const listId = `${id}-results`;
  const [query, setQuery] = useState(value);
  const [searchTerm, setSearchTerm] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remote, setRemote] = useState(null);
  const term = searchTerm.trim();
  const matching = remote?.term === term;
  const results = searchPlaces
    ? matching ? remote.items : []
    : searchDeparturePlaces(searchTerm);
  const searchError = searchPlaces && matching ? remote.error : "";
  const searching = Boolean(searchPlaces && open && term && !matching);

  useEffect(() => {
    setQuery(value ?? "");
  }, [value]);

  useEffect(() => {
    if (!searchPlaces || !open || !term) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const places = await searchPlaces(term, controller.signal);
        if (!controller.signal.aborted) {
          setRemote({
            term,
            items: places.map((place) => ({ ...place, name: place.place_name })),
            error: "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRemote({ term, items: [], error: error.message });
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchPlaces, open, term]);

  function close() {
    setOpen(false);
    setQuery(value);
    setActiveIndex(-1);
  }
  async function choose(result) {
    if (disabled) return;

    setOpen(false);
    setActiveIndex(-1);

    if (searchPlaces) {
      setQuery(value ?? "");
      await onSelect(result);
    } else {
      onSelect(result.name);
      setQuery(result.name);
    }
  }
  function onKeyDown(event) {
    if (disabled) return;
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => {
        if (!results.length) return -1;
        if (index === -1) return direction === 1 ? 0 : results.length - 1;
        return (index + direction + results.length) % results.length;
      });
    } else if (event.key === "Enter" && open && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  }

  return (
    <div className="departure-input">
      <span className="person-avatar" style={{ background: person.color }}>
        {person.initials}
      </span>
      <label htmlFor={id}>{person.name}</label>
      <div
        className="departure-search"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
      >
        <TextInput
          id={id}
          role="combobox"
          aria-label={`${person.name} 출발 위치 검색`}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          autoComplete="off"
          placeholder="장소 또는 주소 검색"
          value={query}
          onFocus={() => {
            setQuery(value);
            setSearchTerm("");
            setActiveIndex(-1);
            setOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchTerm(event.target.value);
            setActiveIndex(-1);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          disabled={disabled}
        />
        {open && (
          <div className="departure-suggestions">
            <p className="departure-results-label">
              장소 검색 결과 <span>{searchPlaces ? "" : "예시 데이터"}</span>
            </p>
            <ul id={listId} role="listbox" aria-label={`${person.name} 출발지 검색 후보`}>
              {results.map((result, index) => (
                <li role="none" key={result.id}>
                  <button
                    type="button"
                    role="option"
                    id={`${listId}-${index}`}
                    aria-selected={index === activeIndex}
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(result)}
                  >
                    <Icon name="pin" size={15} />
                    <span>
                      <strong>{result.name}</strong>
                      <small>{result.address}</small>
                      <small>{result.detail}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {searching && (
                <p className="departure-no-results" role="status">
                  장소를 검색하는 중이에요.
                </p>
              )}
              {searchError && (
                <p className="departure-no-results" role="alert">
                  {searchError}
                </p>
              )}
            {!results.length && !searching && !searchError && (!searchPlaces || term) && (
              <p className="departure-no-results" role="status">
                검색 결과가 없어요.
                <br />
                다른 역 이름이나 주소로 검색해 주세요.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
