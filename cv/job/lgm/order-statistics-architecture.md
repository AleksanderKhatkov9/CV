# Order Statistics Architecture Documentation

## Overview

The Order Statistics module is a comprehensive system for generating, managing, and visualizing statistical data about orders and billboards (boards) in the BZRMediaSpace application. It provides filtering capabilities by city, client, construction type, and date range, with data aggregation and JSON export functionality.

## System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     Nova Admin Interface                         │
│  (UpdateOrderStatistic & UpdateBoardStatistic Actions)          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Service Layer                                 │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐ │
│  │ OrderNovaService     │  │ BoardNovaService                 │ │
│  │ (OrderNovaInterface) │  │ (BoardNovaInterface)             │ │
│  └──────────────────────┘  └──────────────────────────────────┘ │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ OrderResponseServices (OrderResponseInterface)           │   │
│  │ - Session data management                                │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Layer                                    │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐ │
│  │ Database Queries     │  │ Session Storage                  │ │
│  │ (order_statistics)   │  │ (order_data1, order_data2)       │ │
│  └──────────────────────┘  └──────────────────────────────────┘ │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Diagram Model (JSON data persistence)                    │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Controllers

#### AdminOrderStatisticController
**Location:** `app/Http/Controllers/Backend/AdminOrderStatisticController.php`

**Responsibilities:**
- Provides HTTP endpoints for order statistics operations
- Bridges Nova actions with service layer
- Returns JSON responses for statistics data

**Key Methods:**
- `showNovaOrderCard(Request $request, $order)` - Displays order card in Nova
- `responseBoarderStatistic(Request $request)` - Returns board statistics from session
- `responseOrderStatistic(Request $request)` - Returns order statistics from session
- `responseBoarderChart()` - Returns board chart data from Diagram model
- `responseOrderChart()` - Returns order chart data from Diagram model

**Data Flow:**
```
HTTP Request → Controller → OrderResponseServices → Session/Database → JSON Response
```

### 2. Nova Actions (User Interface Layer)

#### UpdateOrderStatistic
**Location:** `app/Nova/Actions/UpdateOrderStatistic.php`

**Purpose:** Detached Nova action for generating order statistics

**Features:**
- Multi-select city dropdown
- Multi-select client checkboxes
- Multi-select construction type checkboxes
- Date range picker (start and end dates)
- Queued action processing

**Input Fields:**
```
- city (required): Single city selection
- clients_selected (required): Multiple client selection with "All" option
- types_selected (required): Multiple construction type selection with "All" option
- дата_начала (required): Start date in DD.MM.YYYY format
- дата_окончания (required): End date in DD.MM.YYYY format
```

**Processing Flow:**
1. Collects user input from form fields
2. Passes data to OrderNovaService
3. Returns success/error message via DetachedAction

#### UpdateBoardStatistic
**Location:** `app/Nova/Actions/UpdateBoardStatistic.php`

**Purpose:** Detached Nova action for generating board statistics

**Features:**
- Multi-select city dropdown
- Multi-select client checkboxes (filtered by storage directories)
- Multi-select construction type checkboxes
- Caching mechanism for company names (60-second TTL)
- File system integration for company name discovery

**Input Fields:**
```
- city (required): Single city selection
- clients_selected (required): Multiple client selection with "All" option
- types_selected (required): Multiple construction type selection with "All" option
```

**Processing Flow:**
1. Retrieves company names from storage/app/public/boards directories
2. Caches results for 60 seconds
3. Filters clients based on available storage directories
4. Passes data to BoardNovaService
5. Returns success/error message via DetachedAction

### 3. Service Layer

#### OrderNovaService
**Location:** `app/Services/Nova/OrderNovaService.php`

**Implements:** `OrderNovaInterface`

**Core Responsibility:** Generate comprehensive order statistics with multiple aggregation perspectives

**Key Methods:**

##### responseDataOrder($data)
**Purpose:** Main orchestration method that generates all order statistics

**Input Parameters:**
```php
$data = [
    'city'   => int|null,           // City ID
    'client' => string|null,        // Comma-separated client IDs or 'all'
    'type'   => string|null,        // Comma-separated type IDs or 'all'
    'date1'  => string,             // Start date
    'date2'  => string              // End date
]
```

**Output:** Array containing four statistical perspectives:
```php
[
    'allSides'   => array,  // Statistics by type and city
    'client'     => array,  // Statistics by client and city
    'types'      => array,  // Statistics by type in specific city
    'cityClient' => array,  // Statistics by client in specific city
    'json'       => array   // Combined JSON data
]
```

##### showAllNumberSidesNovaOrder($type, $time1, $time2)
**Purpose:** Generate statistics aggregated by construction type and city

**Query Logic:**
- Groups by board type and city
- Counts distinct models (unique orders)
- Counts total board sides
- Filters by type if specified
- Date range filtering

**Output Columns:**
```
- title: Construction type name
- city: City name
- count: Number of distinct models
- count_board_sides: Total number of board sides
```

##### showNumberDesignClientNovaOrder($client, $time1, $time2)
**Purpose:** Generate statistics aggregated by client and city

**Query Logic:**
- Groups by client company name and city
- Counts distinct models
- Counts total board sides
- Filters by client if specified
- Date range filtering

**Output Columns:**
```
- client: Client company name
- city: City name
- count: Number of distinct models
- count_board_sides: Total number of board sides
```

##### showNumberDesignTypesNovaOrder($type, $city_id, $time1, $time2)
**Purpose:** Generate statistics by construction type within a specific city

**Query Logic:**
- Filters by specific city
- Groups by construction type and city
- Counts distinct models
- Counts total board sides
- Filters by type if specified
- Date range filtering

**Output Columns:**
```
- title: Construction type name
- city: City name
- count: Number of distinct models
- count_board_sides: Total number of board sides
```

##### showNumberDesignClientSidesCityNovaOrder($client, $city_id, $time1, $time2)
**Purpose:** Generate statistics by client within a specific city

**Query Logic:**
- Filters by specific city
- Groups by client and city
- Counts distinct models
- Counts total board sides
- Filters by client if specified
- Date range filtering

**Output Columns:**
```
- city: City name
- client: Client company name
- count: Number of distinct models
- count_board_sides: Total number of board sides
```

##### generateJsonOrder($data1, $data2, $data3, $data4)
**Purpose:** Combine all statistical perspectives into JSON format and persist to session

**Process:**
1. Combines four data arrays into single structure
2. Calls createDiagramOrder() to persist data
3. Encodes to JSON with pretty printing and Unicode support
4. Stores in session under key 'order_data2'
5. Returns combined data array

**JSON Encoding Options:**
- `JSON_THROW_ON_ERROR`: Throw exception on encoding error
- `JSON_PRETTY_PRINT`: Format output with indentation
- `JSON_UNESCAPED_SLASHES`: Don't escape forward slashes
- `JSON_UNESCAPED_UNICODE`: Don't escape Unicode characters

##### createDiagramOrder($data)
**Purpose:** Persist order statistics to Diagram model for long-term storage

**Logic:**
1. Checks if Diagram record with title 'orders' exists
2. If exists: Updates existing record with new data
3. If not exists: Creates new Diagram record
4. Logs warning if data is empty

**Database Interaction:**
- Model: `Diagram`
- Title: 'orders'
- Data: JSON-encoded statistics

#### BoardNovaService
**Location:** `app/Services/Nova/BoardNovaService.php`

**Implements:** `BoardNovaInterface`

**Core Responsibility:** Generate comprehensive board (billboard) statistics with multiple aggregation perspectives

**Architecture:** Mirrors OrderNovaService structure with board-specific logic

**Key Methods:**
- `getDataOrder($data)` - Static method for data retrieval
- `responseDataBoardSelect($data)` - Main orchestration method
- `showAllNumberSidesNovaBoardSelect($type)` - Statistics by type
- `showNumberDesignClientNovaBoardSelect($client, $type)` - Statistics by client
- `showNumberDesignTypesNovaBoardSelect($city_id, $type, $client)` - Statistics by type in city
- `showNumberDesignClientSidesCityNovaBoardSelect($city_id, $client, $type)` - Statistics by client in city
- `generateJsonBorderSelect($data1, $data2, $data3, $data4)` - JSON generation
- `createDiagramBoarder($data)` - Persistence to Diagram model

**Key Differences from OrderNovaService:**
- No date range filtering (board statistics are current state)
- Integrates with file system for company name discovery
- Stores data under Diagram title 'boards' instead of 'orders'
- Stores in session under key 'order_data1'

#### OrderResponseServices
**Location:** `app/Services/Nova/OrderResponseServices.php`

**Implements:** `OrderResponseInterface`

**Core Responsibility:** Manage session-based data retrieval for statistics

**Key Methods:**

##### storeDataInSessionBoards()
**Purpose:** Retrieve board statistics from session

**Process:**
1. Attempts to retrieve 'order_data1' from session
2. Wraps in response object
3. Catches and logs exceptions

**Return:** Response object containing JSON data

##### storeDataInSessionOrders()
**Purpose:** Retrieve order statistics from session

**Process:**
1. Attempts to retrieve 'order_data2' from session
2. Wraps in response object
3. Catches and logs exceptions

**Return:** Response object containing JSON data

**Constructor Behavior:**
- Automatically calls both methods on instantiation
- Ensures data is loaded when service is created

### 4. Data Models

#### OrderStatistic Model
**Location:** `app/Models/OrderStatistic.php`

**Purpose:** Represents individual order statistics records

**Key Attributes:**
- `id`: Primary key
- `model_id`: Reference to order model
- `client_id`: Foreign key to Client
- `city_id`: Foreign key to City
- `type_id`: Foreign key to BoardType
- `created_at`: Timestamp of record creation
- `deleted_at`: Soft delete timestamp

**Relationships:**
- `client()`: HasMany relationship to Client
- `city()`: HasMany relationship to City
- `boardType()`: HasMany relationship to BoardType
- `order()`: HasMany relationship to Order
- `indoorType()`: HasMany relationship to IndoorType

**Soft Deletes:** Enabled via SoftDeletes trait

#### Diagram Model
**Location:** `app/Models/Diagram.php`

**Purpose:** Persistent storage for generated statistics JSON

**Key Attributes:**
- `id`: Primary key
- `title`: Identifier ('orders' or 'boards')
- `data`: JSON-encoded statistics
- `created_at`: Creation timestamp
- `updated_at`: Last update timestamp

**Usage:**
- Stores aggregated statistics for later retrieval
- Supports both board and order statistics
- Allows historical tracking of statistics changes

### 5. Contracts (Interfaces)

#### OrderNovaInterface
**Location:** `app/Contracts/Nova/OrderNovaInterface.php`

**Methods:**
```php
public function responseDataOrder($data);
public function showAllNumberSidesNovaOrder($type, $time1, $time2);
public function showNumberDesignClientNovaOrder($client, $time1, $time2);
public function showNumberDesignTypesNovaOrder($type, $city_id, $time1, $time2);
```

#### BoardNovaInterface
**Location:** `app/Contracts/Nova/BoardNovaInterface.php`

**Methods:**
```php
public static function getDataOrder($data);
public function responseDataBoardSelect($data);
public function showAllNumberSidesNovaBoardSelect($type);
public function showNumberDesignClientNovaBoardSelect($client, $type);
```

#### OrderResponseInterface
**Location:** `app/Contracts/Nova/OrderResponseInterface.php`

**Methods:**
```php
public function storeDataInSessionBoards();
public function storeDataInSessionOrders();
```

## Data Flow Diagrams

### Order Statistics Generation Flow

```
User Action (Nova UI)
        │
        ▼
UpdateOrderStatistic::handle()
        │
        ├─ Collects form data (city, clients, types, dates)
        │
        ▼
OrderNovaService::responseDataOrder()
        │
        ├─ showAllNumberSidesNovaOrder()
        │  └─ Query: GROUP BY type, city
        │
        ├─ showNumberDesignClientNovaOrder()
        │  └─ Query: GROUP BY client, city
        │
        ├─ showNumberDesignTypesNovaOrder()
        │  └─ Query: GROUP BY type, city (filtered by city_id)
        │
        ├─ showNumberDesignClientSidesCityNovaOrder()
        │  └─ Query: GROUP BY client, city (filtered by city_id)
        │
        ▼
generateJsonOrder()
        │
        ├─ Combines all 4 data arrays
        ├─ Encodes to JSON
        ├─ Stores in session (order_data2)
        │
        ▼
createDiagramOrder()
        │
        ├─ Persists to Diagram model
        │
        ▼
Return Success Message
```

### Data Retrieval Flow

```
HTTP Request to Controller
        │
        ▼
AdminOrderStatisticController::responseOrderStatistic()
        │
        ▼
OrderResponseServices::storeDataInSessionOrders()
        │
        ├─ Retrieves 'order_data2' from session
        │
        ▼
Return JSON Response
```

## Database Schema Relationships

```
order_statistics
├── id (PK)
├── model_id (FK → orders)
├── client_id (FK → clients)
├── city_id (FK → cities)
├── type_id (FK → board_types)
├── created_at
├── updated_at
└── deleted_at

clients
├── id (PK)
├── company_name
└── ...

cities
├── id (PK)
├── name
└── ...

board_types
├── id (PK)
├── title
└── ...

diagrams
├── id (PK)
├── title ('orders' or 'boards')
├── data (JSON)
├── created_at
└── updated_at
```

## Key Features and Capabilities

### 1. Multi-Dimensional Filtering
- **By City:** Single city selection
- **By Client:** Multiple client selection with "All" option
- **By Construction Type:** Multiple type selection with "All" option
- **By Date Range:** Start and end date filtering (orders only)

### 2. Data Aggregation
- **Distinct Model Counting:** Counts unique orders/models
- **Board Side Counting:** Counts total board sides
- **Multiple Perspectives:** Four different aggregation views
- **Grouping:** By type, city, client combinations

### 3. Session Management
- **Temporary Storage:** Statistics stored in session for quick retrieval
- **Session Keys:** 'order_data1' (boards), 'order_data2' (orders)
- **Error Handling:** Try-catch blocks with logging

### 4. Persistent Storage
- **Diagram Model:** Long-term storage of statistics
- **JSON Format:** Structured data with Unicode support
- **Update Logic:** Creates new or updates existing records

### 5. Caching (Board Statistics)
- **Company Names Cache:** 60-second TTL
- **File System Integration:** Discovers companies from storage directories
- **Performance Optimization:** Reduces filesystem load

## Error Handling

### Service Layer Error Handling
- **Try-Catch Blocks:** Wrapped in OrderResponseServices methods
- **Logging:** Errors logged with context
- **Graceful Degradation:** Returns response object even on error

### Action Layer Error Handling
- **Exception Catching:** Throwable exceptions caught in handle() methods
- **User Feedback:** Returns DetachedAction::danger() with error message
- **Error Reporting:** Exceptions reported via report() function

### Database Query Error Handling
- **Query Validation:** Checks for empty results
- **Null Coalescing:** Uses ?? operator for optional parameters
- **Type Checking:** Validates 'all' string for filter bypass

## Performance Considerations

### Query Optimization
- **Selective Joins:** Only joins necessary tables
- **Grouping:** Efficient GROUP BY clauses
- **Indexing:** Relies on foreign key indexes
- **Date Range Filtering:** Reduces dataset before aggregation

### Caching Strategy
- **Session Caching:** Reduces repeated database queries
- **File System Caching:** 60-second TTL for company names
- **Diagram Persistence:** Allows offline data access

### Potential Bottlenecks
- **Large Date Ranges:** May return large result sets
- **Multiple Clients/Types:** Increases query complexity
- **Session Storage:** Limited by session storage capacity
- **JSON Encoding:** Large datasets may impact encoding performance

## Security Considerations

### Input Validation
- **Type Casting:** Implicit casting of filter parameters
- **String Parsing:** Comma-separated values parsed without validation
- **Date Validation:** Relies on Laravel's date handling

### Recommendations
- **Explicit Validation:** Add validation rules for all inputs
- **SQL Injection Prevention:** Current implementation uses parameterized queries (safe)
- **Authorization:** Verify user permissions before statistics generation
- **Rate Limiting:** Consider rate limiting for statistics generation

## Integration Points

### Nova Admin Interface
- **Actions:** UpdateOrderStatistic, UpdateBoardStatistic
- **Resource:** Order, OrderStatistic resources
- **Filters:** Multi-select checkboxes, date pickers

### Frontend Components
- **Nova Component:** nova-components/Order
- **Chart Display:** Uses Diagram data for visualization
- **API Endpoints:** Controller methods provide JSON responses

### External Services
- **File System:** Storage/app/public/boards for company discovery
- **Session Storage:** Laravel session for temporary data
- **Database:** MySQL/PostgreSQL for persistent storage

## Configuration and Customization

### Modifying Filter Options
1. Update Nova action fields() method
2. Modify database queries in service methods
3. Add new filter parameters to data array

### Adding New Statistical Perspectives
1. Create new method in service class
2. Implement interface method
3. Add to responseData() orchestration method
4. Update JSON generation

### Changing Storage Mechanism
1. Replace Session::put() with alternative storage
2. Update OrderResponseServices retrieval methods
3. Modify Diagram model usage if needed

### Adjusting Caching Strategy
1. Modify Cache::remember() TTL in UpdateBoardStatistic
2. Add caching to OrderNovaService methods
3. Implement cache invalidation logic

## Common Use Cases

### Use Case 1: Generate Monthly Order Statistics
```
1. User selects city, clients, types
2. Sets date range (1st to last day of month)
3. Clicks "Update Orders" action
4. System generates 4 statistical perspectives
5. Data stored in session and Diagram model
6. User views statistics in dashboard
```

### Use Case 2: Compare Client Performance
```
1. User selects specific city
2. Selects multiple clients
3. Sets date range
4. System generates client-focused statistics
5. Compares distinct models and board sides by client
6. Results displayed in chart format
```

### Use Case 3: Analyze Construction Type Distribution
```
1. User selects city
2. Selects specific construction types
3. Sets date range
4. System generates type-focused statistics
5. Shows distribution across cities
6. Identifies high-performing types
```

## Maintenance and Monitoring

### Key Metrics to Monitor
- **Query Execution Time:** Monitor slow queries
- **Session Size:** Track session data growth
- **Diagram Table Size:** Monitor persistent storage growth
- **Cache Hit Rate:** Measure caching effectiveness

### Regular Maintenance Tasks
- **Session Cleanup:** Clear old session data
- **Diagram Archival:** Archive old statistics records
- **Index Optimization:** Rebuild database indexes
- **Log Review:** Check for errors and warnings

### Troubleshooting Guide

| Issue | Cause | Solution |
|-------|-------|----------|
| Empty statistics | No data in date range | Verify date range and data existence |
| Slow generation | Large dataset | Add date range filtering, optimize queries |
| Session errors | Session storage full | Clear old sessions, increase storage |
| Missing clients | File system mismatch | Verify storage/app/public/boards structure |
| JSON encoding errors | Invalid characters | Check data encoding, use JSON_UNESCAPED_UNICODE |

## Future Enhancements

### Recommended Improvements
1. **Caching Layer:** Implement Redis caching for frequently accessed statistics
2. **Async Processing:** Use queues for large statistics generation
3. **Export Functionality:** Add CSV/Excel export options
4. **Real-time Updates:** Implement WebSocket updates for live statistics
5. **Advanced Filtering:** Add more granular filter options
6. **Data Validation:** Implement comprehensive input validation
7. **API Documentation:** Create OpenAPI/Swagger documentation
8. **Unit Tests:** Add comprehensive test coverage
9. **Performance Monitoring:** Implement APM for performance tracking
10. **Audit Logging:** Track all statistics generation events

## Conclusion

The Order Statistics module provides a robust, multi-dimensional approach to analyzing order and board data. Its layered architecture with clear separation of concerns (Controllers, Services, Models) makes it maintainable and extensible. The dual storage mechanism (session + persistent) balances performance with data durability. Future enhancements should focus on caching optimization, async processing, and comprehensive testing.
