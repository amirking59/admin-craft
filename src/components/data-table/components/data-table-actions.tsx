interface DataTableActionsProps {
  children: React.ReactNode;
  title?: string;
  /** The table's search box: after the title; on a narrow table, the second line's, before the tools. */
  search?: React.ReactNode;
  /** The table's own icon buttons (filter, view, refresh): after the actions; on a narrow table, after the search. */
  tools?: React.ReactNode;
}

/**
 * The bar over a table, laid out by its own width (an open sidebar counts), nothing behind a menu. Narrower than 42rem,
 * two lines, each its own flex row so both end flush: the title and its actions (e.g. "Add"), then the search and the
 * tools. From 42rem the two lines dissolve (`contents`) into one: the title, the search, then the actions and tools.
 */
export const DataTableActions = ({ children, title, search, tools }: DataTableActionsProps) => (
  <div className="@container mb-4">
    <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center">
      <div className="flex items-center gap-2 @2xl:contents">
        {title && <h2 className="me-auto truncate text-xl font-semibold @2xl:me-1">{title}</h2>}
        <div className="flex items-center gap-2 @2xl:order-1">{children}</div>
      </div>
      <div className="flex items-center gap-2 @2xl:contents">
        {/* Takes the room left on its line; on the one line, it pushes the actions and tools to the end. */}
        <div className="flex min-w-0 flex-1 items-center gap-2 @2xl:me-auto @2xl:flex-none">{search}</div>
        <div className="flex items-center gap-2 @2xl:order-2">{tools}</div>
      </div>
    </div>
  </div>
);
